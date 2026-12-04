import { describe, expect, it, vi } from "vitest";
import type { CareerPlan, Journey, StudentProfile } from "../shared/career";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { __careerTestables, studentProfileSchema } from "./career";

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(),
  listLLMModels: vi.fn(),
}));

const profile: StudentProfile = {
  name: "Ari",
  education: "Community college student",
  goal: "Explore a career in data analysis",
  interests: "Evidence, spreadsheets, and public-interest questions",
  skills: "Basic spreadsheets",
  hoursPerWeek: 1,
  targetDate: "2027-06-01",
  challenge: "I need a small, consistent starting point",
};

function context(user: TrpcContext["user"]): TrpcContext {
  return {
    user,
    req: {} as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function planWithTasks(): CareerPlan {
  const milestoneIds = [1, 2, 3, 4].map(() => crypto.randomUUID());
  return {
    focus: "Start with one small proof-of-work",
    guidance: "Keep the next action concrete.",
    milestones: milestoneIds.map((id, index) => ({
      id,
      title: `Milestone ${index + 1}`,
      description: "A practical milestone.",
      skill: "Evidence gathering",
      outcome: "A useful artifact.",
    })),
    tasks: [
      {
        id: crypto.randomUUID(),
        title: "Completed task",
        description: "Already done.",
        minutes: 120,
        category: "practice",
        milestoneId: milestoneIds[0],
        steps: ["Finish it"],
        done: true,
        evidence: "A saved artifact",
      },
      {
        id: crypto.randomUUID(),
        title: "Pending task",
        description: "Needs a smaller next step.",
        minutes: 90,
        category: "project",
        milestoneId: milestoneIds[0],
        steps: ["Draft", "Review"],
        done: false,
      },
    ],
    skills: [{ name: "Evidence gathering", level: 20, target: 60 }],
    generatedAt: new Date().toISOString(),
  };
}

describe("career backend contracts", () => {
  it("bounds profile fields and requires a non-empty target date", () => {
    expect(() => studentProfileSchema.parse(profile)).not.toThrow();
    expect(() =>
      studentProfileSchema.parse({ ...profile, hoursPerWeek: 41 })
    ).toThrow();
    expect(() =>
      studentProfileSchema.parse({ ...profile, targetDate: "" })
    ).toThrow();
    expect(() =>
      studentProfileSchema.parse({ ...profile, name: "x", userId: 99 })
    ).toThrow();
    expect(() =>
      studentProfileSchema.parse({ ...profile, skills: "" })
    ).not.toThrow();
    expect(() =>
      studentProfileSchema.parse({ ...profile, targetDate: "2027-02-30" })
    ).toThrow();
  });

  it("rejects protected reads without a real authenticated user", async () => {
    const caller = appRouter.createCaller(context(null));
    await expect(caller.career.getJourney()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("creates server-owned UUIDs, false task state, and preserves completed history", () => {
    const ai = {
      focus: "Build a first proof-of-work",
      guidance: "Use short sessions and record evidence.",
      milestones: [1, 2, 3, 4].map(index => ({
        title: `Milestone ${index}`,
        description: "A practical milestone.",
        skill: "Evidence gathering",
        outcome: "A portfolio-ready artifact.",
      })),
      tasks: [1, 2, 3].map(index => ({
        title: `Task ${index}`,
        description: "A small action.",
        minutes: 40,
        category: "practice",
        milestoneIndex: index - 1,
        steps: ["Do the action"],
      })),
      skills: [{ name: "Evidence gathering", level: 15, target: 60 }],
    };
    const oldPlan = planWithTasks();
    const plan = __careerTestables.buildPlanFromAi(ai, profile, oldPlan);
    expect(
      plan.milestones.filter(milestone => !milestone.archived)
    ).toHaveLength(4);
    expect(
      plan.milestones.find(
        milestone => milestone.id === oldPlan.tasks[0].milestoneId
      )?.archived
    ).toBe(true);
    expect(plan.tasks[0]).toMatchObject({
      id: oldPlan.tasks[0].id,
      done: true,
    });
    expect(plan.tasks.slice(1).every(task => task.done === false)).toBe(true);
    expect(new Set(plan.tasks.map(task => task.id)).size).toBe(
      plan.tasks.length
    );
    expect(
      plan.tasks.slice(1).reduce((sum, task) => sum + task.minutes, 0)
    ).toBeLessThanOrEqual(60);
    const moreTasks = { ...ai, tasks: [...ai.tasks, ...ai.tasks.slice(0, 2)] };
    const regenerated = __careerTestables.buildPlanFromAi(
      moreTasks,
      profile,
      plan
    );
    expect(regenerated.tasks).toHaveLength(6);
    expect(
      regenerated.tasks
        .filter(task => !task.done)
        .reduce((sum, task) => sum + task.minutes, 0)
    ).toBeLessThanOrEqual(60);
    expect(regenerated.tasks[0]).toEqual(oldPlan.tasks[0]);
  });

  it("adjusts pending tasks while retaining completed task evidence", () => {
    const journey: Journey = {
      profile: { ...profile, hoursPerWeek: 4 },
      plan: planWithTasks(),
      journal: [],
      checkIns: [],
    };
    const completed = journey.plan!.tasks[0];
    const updated = __careerTestables.applyCheckInGuidance(journey, {
      focus: "Make the next task smaller",
      guidance: "Work in one short session.",
      taskUpdates: [
        {
          taskId: journey.plan!.tasks[1].id,
          title: "Smaller pending task",
          description: "A narrower action.",
          minutes: 25,
          steps: ["Open the file", "Make one change"],
        },
      ],
    });
    expect(updated.plan!.tasks[0]).toEqual(completed);
    expect(updated.plan!.tasks[1]).toMatchObject({
      title: "Smaller pending task",
      minutes: 25,
      done: false,
    });
  });

  it("surfaces AI failure instead of making up a successful plan", async () => {
    const llm = await import("./_core/llm");
    vi.mocked(llm.listLLMModels).mockRejectedValueOnce(
      new Error("upstream unavailable")
    );
    await expect(
      __careerTestables.generatePlanFor(profile, null)
    ).rejects.toThrow("Career guidance generation failed");
  });
});
