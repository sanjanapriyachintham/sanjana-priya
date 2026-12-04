import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type {
  CareerPlan,
  CareerTask,
  CheckIn,
  JournalEntry,
  Journey,
  StudentProfile,
} from "@shared/career";
import { careerJourneys } from "../drizzle/schema";
import { getDb } from "./db";
import { invokeLLM, listLLMModels } from "./_core/llm";
import { protectedProcedure, router } from "./_core/trpc";

const MODEL_ID = "gpt-6-luna";
const MAX_LLM_COMPLETION_TOKENS = 2400;

const boundedText = (max: number) => z.string().trim().min(1).max(max);
const optionalBoundedText = (max: number) =>
  z.string().trim().max(max).optional();

export const studentProfileSchema = z
  .object({
    name: boundedText(120),
    education: boundedText(2_000),
    goal: boundedText(1_000),
    interests: boundedText(2_000),
    skills: z.string().trim().max(2_000),
    hoursPerWeek: z.number().int().min(1).max(40),
    targetDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine(value => {
        const date = new Date(value + "T00:00:00Z");
        return (
          !Number.isNaN(date.getTime()) &&
          date.toISOString().slice(0, 10) === value
        );
      }, "Choose a valid target date."),
    challenge: boundedText(2_000),
  })
  .strict();

const careerTaskSchema = z
  .object({
    id: z.string().uuid(),
    title: boundedText(240),
    description: boundedText(2_000),
    minutes: z.number().int().min(1).max(480),
    category: boundedText(120),
    milestoneId: z.string().uuid(),
    steps: z.array(boundedText(500)).min(1).max(8),
    done: z.boolean(),
    evidence: optionalBoundedText(2_000),
  })
  .strict();

const milestoneSchema = z
  .object({
    id: z.string().uuid(),
    title: boundedText(240),
    description: boundedText(2_000),
    skill: boundedText(240),
    outcome: boundedText(2_000),
    archived: z.boolean().optional(),
  })
  .strict();

const careerPlanSchema = z
  .object({
    focus: boundedText(1_000),
    guidance: boundedText(4_000),
    needsRefresh: z.boolean().optional(),
    milestones: z.array(milestoneSchema).min(4).max(1_000),
    tasks: z.array(careerTaskSchema).min(3).max(5_000),
    skills: z
      .array(
        z
          .object({
            name: boundedText(160),
            level: z.number().int().min(0).max(100),
            target: z.number().int().min(1).max(100),
          })
          .strict()
      )
      .min(1)
      .max(12),
    generatedAt: boundedText(80),
  })
  .strict();

const journeySchema = z
  .object({
    profile: studentProfileSchema,
    plan: careerPlanSchema.nullable(),
    journal: z.array(
      z
        .object({
          id: z.string().uuid(),
          text: boundedText(4_000),
          evidence: z.string().max(4_000),
          createdAt: boundedText(80),
        })
        .strict()
    ),
    checkIns: z.array(
      z
        .object({
          id: z.string().uuid(),
          mood: boundedText(120),
          blocker: z.string().max(2_000),
          note: z.string().max(4_000),
          createdAt: boundedText(80),
        })
        .strict()
    ),
  })
  .strict();

const saveProfileInput = studentProfileSchema;
const toggleTaskInput = z
  .object({
    id: z.string().uuid(),
    done: z.boolean(),
    evidence: z.string().trim().max(2_000).optional(),
  })
  .strict();
const checkInInput = z
  .object({
    mood: z.string().trim().min(1).max(120),
    blocker: z.string().trim().max(2_000),
    note: z.string().trim().max(4_000),
  })
  .strict();
const journalInput = z
  .object({
    text: boundedText(4_000),
    evidence: z.string().trim().max(4_000),
  })
  .strict();

const aiMilestoneSchema = z
  .object({
    title: boundedText(240),
    description: boundedText(2_000),
    skill: boundedText(240),
    outcome: boundedText(2_000),
  })
  .strict();
const aiTaskSchema = z
  .object({
    title: boundedText(240),
    description: boundedText(2_000),
    minutes: z.number().int().min(5).max(480),
    category: boundedText(120),
    milestoneIndex: z.number().int().min(0).max(3),
    steps: z.array(boundedText(500)).min(1).max(8),
  })
  .strict();
const aiSkillSchema = z
  .object({
    name: boundedText(160),
    level: z.number().int().min(0).max(100),
    target: z.number().int().min(1).max(100),
  })
  .strict();
const aiPlanSchema = z
  .object({
    focus: boundedText(1_000),
    guidance: boundedText(4_000),
    milestones: z.array(aiMilestoneSchema).length(4),
    tasks: z.array(aiTaskSchema).min(3).max(5),
    skills: z.array(aiSkillSchema).min(1).max(12),
  })
  .strict();

const aiCheckInSchema = z
  .object({
    focus: boundedText(1_000),
    guidance: boundedText(4_000),
    taskUpdates: z
      .array(
        z
          .object({
            taskId: z.string().uuid(),
            title: boundedText(240),
            description: boundedText(2_000),
            minutes: z.number().int().min(5).max(480),
            steps: z.array(boundedText(500)).min(1).max(8),
          })
          .strict()
      )
      .max(5),
  })
  .strict();

const CAREER_PLAN_JSON_SCHEMA = {
  type: "object",
  properties: {
    focus: { type: "string" },
    guidance: { type: "string" },
    milestones: {
      type: "array",
      minItems: 4,
      maxItems: 4,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          skill: { type: "string" },
          outcome: { type: "string" },
        },
        required: ["title", "description", "skill", "outcome"],
        additionalProperties: false,
      },
    },
    tasks: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          minutes: { type: "integer" },
          category: { type: "string" },
          milestoneIndex: { type: "integer", minimum: 0, maximum: 3 },
          steps: {
            type: "array",
            items: { type: "string" },
            minItems: 1,
            maxItems: 8,
          },
        },
        required: [
          "title",
          "description",
          "minutes",
          "category",
          "milestoneIndex",
          "steps",
        ],
        additionalProperties: false,
      },
    },
    skills: {
      type: "array",
      minItems: 1,
      maxItems: 12,
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          level: { type: "integer", minimum: 0, maximum: 100 },
          target: { type: "integer", minimum: 1, maximum: 100 },
        },
        required: ["name", "level", "target"],
        additionalProperties: false,
      },
    },
  },
  required: ["focus", "guidance", "milestones", "tasks", "skills"],
  additionalProperties: false,
} as const;

const CHECK_IN_JSON_SCHEMA = {
  type: "object",
  properties: {
    focus: { type: "string" },
    guidance: { type: "string" },
    taskUpdates: {
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        properties: {
          taskId: { type: "string" },
          title: { type: "string" },
          description: { type: "string" },
          minutes: { type: "integer" },
          steps: {
            type: "array",
            items: { type: "string" },
            minItems: 1,
            maxItems: 8,
          },
        },
        required: ["taskId", "title", "description", "minutes", "steps"],
        additionalProperties: false,
      },
    },
  },
  required: ["focus", "guidance", "taskUpdates"],
  additionalProperties: false,
} as const;

class CareerGenerationError extends Error {
  constructor() {
    super("Career guidance generation failed");
    this.name = "CareerGenerationError";
  }
}

function databaseError(): TRPCError {
  return new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: "Career data is temporarily unavailable. Please retry.",
  });
}

function generationError(message: string): TRPCError {
  return new TRPCError({ code: "INTERNAL_SERVER_ERROR", message });
}

async function getCareerDb() {
  const db = await getDb();
  if (!db) throw databaseError();
  return db;
}

function decodeJourney(value: unknown): Journey {
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    return journeySchema.parse(parsed) as Journey;
  } catch {
    throw databaseError();
  }
}

async function readJourney(userId: number): Promise<Journey | null> {
  try {
    const db = await getCareerDb();
    const rows = await db
      .select({ journeyData: careerJourneys.journeyData })
      .from(careerJourneys)
      .where(eq(careerJourneys.userId, userId))
      .limit(1);
    const row = rows[0];
    return row ? decodeJourney(row.journeyData) : null;
  } catch {
    throw databaseError();
  }
}

async function writeJourney(
  userId: number,
  journey: Journey
): Promise<Journey> {
  try {
    const db = await getCareerDb();
    const journeyData = JSON.stringify(journeySchema.parse(journey));
    await db
      .insert(careerJourneys)
      .values({ userId, journeyData })
      .onDuplicateKeyUpdate({ set: { journeyData, updatedAt: new Date() } });
    return journey;
  } catch {
    throw databaseError();
  }
}

function textFromCompletion(content: unknown): string {
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter(
        (part): part is { type: "text"; text: string } =>
          typeof part === "object" &&
          part !== null &&
          (part as { type?: unknown }).type === "text" &&
          typeof (part as { text?: unknown }).text === "string"
      )
      .map(part => part.text)
      .join("\n")
      .trim();
  }
  return "";
}

function parseJsonObject(text: string): unknown {
  const withoutFence = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(withoutFence);
  } catch {
    const start = withoutFence.indexOf("{");
    const end = withoutFence.lastIndexOf("}");
    if (start < 0 || end <= start) throw new CareerGenerationError();
    try {
      return JSON.parse(withoutFence.slice(start, end + 1));
    } catch {
      throw new CareerGenerationError();
    }
  }
}

async function callStructured<T>(
  messages: { role: "system" | "user"; content: string }[],
  schemaName: string,
  schema: Record<string, unknown>,
  parse: (value: unknown) => T
): Promise<T> {
  try {
    const models = await listLLMModels();
    if (!models.data.some(model => model.id === MODEL_ID))
      throw new CareerGenerationError();

    const result = await invokeLLM({
      model: MODEL_ID,
      messages,
      reasoning: { effort: "low" },
      max_completion_tokens: MAX_LLM_COMPLETION_TOKENS,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: schemaName,
          strict: true,
          schema,
        },
      },
    });
    const resultWithError = result as unknown as {
      error?: unknown;
      choices?: Array<{ message?: { content?: unknown } }>;
    };
    if (resultWithError.error) throw new CareerGenerationError();
    const text = textFromCompletion(
      resultWithError.choices?.[0]?.message?.content
    );
    if (!text) throw new CareerGenerationError();
    return parse(parseJsonObject(text));
  } catch (error) {
    if (error instanceof CareerGenerationError) throw error;
    throw new CareerGenerationError();
  }
}

function clampTaskMinutes(minutes: number, hoursPerWeek: number): number {
  return Math.max(15, Math.min(120, Math.min(minutes, hoursPerWeek * 60)));
}

function fitTasksWithinMinutes<T extends { minutes: number }>(
  tasks: T[],
  budget: number
): T[] {
  const normalized = tasks.map(task => ({
    ...task,
    minutes: Math.max(15, Math.min(120, task.minutes)),
  }));
  const minimum = Math.max(
    1,
    Math.min(15, Math.floor(budget / Math.max(1, tasks.length)))
  );
  let total = normalized.reduce((sum, task) => sum + task.minutes, 0);
  for (
    let index = normalized.length - 1;
    index >= 0 && total > budget;
    index -= 1
  ) {
    const reducible = normalized[index].minutes - minimum;
    const reduction = Math.min(reducible, total - budget);
    normalized[index] = {
      ...normalized[index],
      minutes: normalized[index].minutes - reduction,
    };
    total -= reduction;
  }
  return normalized;
}

function fitTasksToWeeklyHours<T extends { minutes: number }>(
  tasks: T[],
  hoursPerWeek: number
): T[] {
  return fitTasksWithinMinutes(
    tasks.map(task => ({
      ...task,
      minutes: clampTaskMinutes(task.minutes, hoursPerWeek),
    })),
    hoursPerWeek * 60
  );
}

function buildPlanFromAi(
  ai: z.infer<typeof aiPlanSchema>,
  profile: StudentProfile,
  oldPlan: CareerPlan | null
): CareerPlan {
  const milestones = ai.milestones.map(milestone => ({
    ...milestone,
    id: crypto.randomUUID(),
  }));
  const generatedTasks = fitTasksToWeeklyHours(
    ai.tasks.map(task => ({
      id: crypto.randomUUID(),
      title: task.title,
      description: task.description,
      minutes: task.minutes,
      category: task.category,
      milestoneId: milestones[task.milestoneIndex].id,
      steps: task.steps,
      done: false,
    })),
    profile.hoursPerWeek
  );
  const completedTasks = oldPlan?.tasks.filter(task => task.done) ?? [];
  const completedMilestoneIds = new Set(
    completedTasks.map(task => task.milestoneId)
  );
  const archivedMilestones =
    oldPlan?.milestones
      .filter(milestone => completedMilestoneIds.has(milestone.id))
      .map(milestone => ({ ...milestone, archived: true })) ?? [];
  const skills = ai.skills.map(skill => ({
    name: skill.name,
    level: Math.min(skill.level, skill.target),
    target: Math.max(skill.target, skill.level),
  }));
  const plan: CareerPlan = {
    focus: ai.focus,
    guidance: ai.guidance,
    milestones: [...milestones, ...archivedMilestones],
    tasks: [...completedTasks, ...generatedTasks],
    skills,
    generatedAt: new Date().toISOString(),
  };
  return careerPlanSchema.parse(plan) as CareerPlan;
}

function planningPrompt(
  profile: StudentProfile,
  oldPlan: CareerPlan | null
): string {
  return JSON.stringify({
    profile,
    existingCompletedTaskCount:
      oldPlan?.tasks.filter(task => task.done).length ?? 0,
    instructions: [
      "Create a broad, practical career roadmap for the student's stated goal; do not assume a design career.",
      "Return exactly four milestones with clear practical outcomes, plus three to five manageable tasks.",
      `Keep the total task minutes at or below ${profile.hoursPerWeek * 60} minutes per week and make each task independently actionable.`,
      "Include clear steps and useful categories such as exploration, practice, project, communication, or reflection.",
      "Skill levels are estimated planning baselines, not measured proficiency, readiness scores, or guarantees.",
      "Do not include IDs or dates; the server supplies those fields.",
    ],
  });
}

async function generatePlanFor(
  profile: StudentProfile,
  oldPlan: CareerPlan | null
): Promise<CareerPlan> {
  const ai = await callStructured(
    [
      {
        role: "system",
        content:
          "You are Northstar, a careful student career planning assistant. Output only the requested JSON object.",
      },
      { role: "user", content: planningPrompt(profile, oldPlan) },
    ],
    "northstar_career_plan",
    CAREER_PLAN_JSON_SCHEMA,
    value => aiPlanSchema.parse(value)
  );
  return buildPlanFromAi(ai, profile, oldPlan);
}

function checkInPrompt(journey: Journey, checkIn: CheckIn): string {
  const pendingTasks = journey.plan?.tasks.filter(task => !task.done) ?? [];
  return JSON.stringify({
    profile: journey.profile,
    checkIn,
    currentFocus: journey.plan?.focus ?? "No roadmap focus yet",
    currentGuidance: journey.plan?.guidance ?? "",
    pendingTasks: pendingTasks.map(task => ({
      id: task.id,
      title: task.title,
      description: task.description,
      minutes: task.minutes,
      steps: task.steps,
    })),
    instructions: [
      "Give focused, compassionate next-step guidance based on the check-in.",
      "Adjust only pending tasks; never mark anything complete and never remove completed history.",
      "Return updates only for pending task IDs that need a realistic adjustment. Keep each task within 15 to 120 minutes.",
      "Do not claim objective skill proficiency or job readiness.",
    ],
  });
}

async function generateCheckInGuidance(
  journey: Journey,
  checkIn: CheckIn
): Promise<z.infer<typeof aiCheckInSchema>> {
  return callStructured(
    [
      {
        role: "system",
        content:
          "You are Northstar, a careful student career coach. Output only the requested JSON object.",
      },
      { role: "user", content: checkInPrompt(journey, checkIn) },
    ],
    "northstar_check_in_guidance",
    CHECK_IN_JSON_SCHEMA,
    value => aiCheckInSchema.parse(value)
  );
}

function applyCheckInGuidance(
  journey: Journey,
  guidance: z.infer<typeof aiCheckInSchema>
): Journey {
  if (!journey.plan) return journey;
  const pendingIds = new Set(
    journey.plan.tasks.filter(task => !task.done).map(task => task.id)
  );
  const updates = new Map(
    guidance.taskUpdates
      .filter(update => pendingIds.has(update.taskId))
      .map(update => [update.taskId, update])
  );
  const updatedTasks = journey.plan.tasks.map(task => {
    const update = updates.get(task.id);
    if (!update || task.done) return task;
    return {
      ...task,
      title: update.title,
      description: update.description,
      minutes: update.minutes,
      steps: update.steps,
      done: false,
    };
  });
  // Completed tasks are lasting history, not part of the new pending-time budget.
  const pending = fitTasksWithinMinutes(
    updatedTasks.filter(task => !task.done),
    journey.profile.hoursPerWeek * 60
  );
  const pendingById = new Map(pending.map(task => [task.id, task]));
  const tasks = updatedTasks.map(task => pendingById.get(task.id) ?? task);
  return {
    ...journey,
    plan: {
      ...journey.plan,
      focus: guidance.focus,
      guidance: guidance.guidance,
      tasks,
      generatedAt: new Date().toISOString(),
    },
  };
}

export const careerRouter = router({
  // cacheScope partitions browser cache only. Ownership always comes from ctx.user.
  getJourney: protectedProcedure
    .input(
      z
        .object({ cacheScope: z.string().max(120) })
        .strict()
        .optional()
    )
    .query(async ({ ctx }) => readJourney(ctx.user.id)),

  saveProfile: protectedProcedure
    .input(saveProfileInput)
    .mutation(async ({ ctx, input }) => {
      const current = await readJourney(ctx.user.id);
      const journey: Journey = {
        profile: input,
        plan: current?.plan
          ? {
              ...current.plan,
              needsRefresh:
                current.plan.needsRefresh ||
                JSON.stringify(current.profile) !== JSON.stringify(input),
            }
          : null,
        journal: current?.journal ?? [],
        checkIns: current?.checkIns ?? [],
      };
      return writeJourney(ctx.user.id, journey);
    }),

  generatePlan: protectedProcedure.mutation(async ({ ctx }) => {
    const current = await readJourney(ctx.user.id);
    if (!current) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Save your student profile before generating a roadmap.",
      });
    }
    let plan: CareerPlan;
    try {
      plan = await generatePlanFor(current.profile, current.plan);
    } catch {
      throw generationError(
        "We couldn't generate your roadmap right now. Your saved profile is safe—please retry."
      );
    }
    const latest = (await readJourney(ctx.user.id)) ?? current;
    if (JSON.stringify(latest.profile) !== JSON.stringify(current.profile)) {
      throw generationError(
        "Your profile changed while we were planning. Please build your roadmap again using your latest details."
      );
    }
    const completed = latest.plan?.tasks.filter(task => task.done) ?? [];
    const completedIds = new Set(completed.map(task => task.milestoneId));
    const archive =
      latest.plan?.milestones
        .filter(m => completedIds.has(m.id))
        .map(m => ({ ...m, archived: true })) ?? [];
    const fresh = plan.tasks.filter(task => !task.done);
    return writeJourney(ctx.user.id, {
      ...latest,
      plan: {
        ...plan,
        milestones: [...plan.milestones.filter(m => !m.archived), ...archive],
        tasks: [...completed, ...fresh],
      },
    });
  }),

  toggleTask: protectedProcedure
    .input(toggleTaskInput)
    .mutation(async ({ ctx, input }) => {
      const current = await readJourney(ctx.user.id);
      if (!current?.plan)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Generate a roadmap before updating tasks.",
        });
      const task = current.plan.tasks.find(
        candidate => candidate.id === input.id
      );
      if (!task)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "That task is no longer available.",
        });
      const tasks = current.plan.tasks.map(candidate =>
        candidate.id === input.id
          ? {
              ...candidate,
              done: input.done,
              ...(input.evidence !== undefined
                ? { evidence: input.evidence || undefined }
                : {}),
            }
          : candidate
      );
      return writeJourney(ctx.user.id, {
        ...current,
        plan: { ...current.plan, tasks },
      });
    }),

  checkIn: protectedProcedure
    .input(checkInInput)
    .mutation(async ({ ctx, input }) => {
      const current = await readJourney(ctx.user.id);
      if (!current)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Save your student profile before checking in.",
        });
      const last = current.checkIns[current.checkIns.length - 1];
      const isRetry =
        last &&
        last.mood === input.mood &&
        last.blocker === input.blocker &&
        last.note === input.note;
      const checkIn: CheckIn = isRetry
        ? last
        : {
            id: crypto.randomUUID(),
            ...input,
            createdAt: new Date().toISOString(),
          };
      const saved = isRetry
        ? current
        : await writeJourney(ctx.user.id, {
            ...current,
            checkIns: [...current.checkIns, checkIn],
          });
      if (!saved.plan) {
        throw generationError(
          "Your check-in was saved. Generate a roadmap before requesting focused guidance."
        );
      }
      let guidance: z.infer<typeof aiCheckInSchema>;
      try {
        guidance = await generateCheckInGuidance(saved, checkIn);
      } catch {
        throw generationError(
          "Your check-in was saved, but guidance is temporarily unavailable. Please retry."
        );
      }
      const latest = (await readJourney(ctx.user.id)) ?? saved;
      return writeJourney(ctx.user.id, applyCheckInGuidance(latest, guidance));
    }),

  addJournal: protectedProcedure
    .input(journalInput)
    .mutation(async ({ ctx, input }) => {
      const current = await readJourney(ctx.user.id);
      if (!current)
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Save your student profile before adding a journal entry.",
        });
      const entry: JournalEntry = {
        id: crypto.randomUUID(),
        ...input,
        createdAt: new Date().toISOString(),
      };
      return writeJourney(ctx.user.id, {
        ...current,
        journal: [...current.journal, entry],
      });
    }),
});

export const __careerTestables = {
  aiPlanSchema,
  aiCheckInSchema,
  careerPlanSchema,
  journeySchema,
  fitTasksToWeeklyHours,
  buildPlanFromAi,
  generatePlanFor,
  applyCheckInGuidance,
};
