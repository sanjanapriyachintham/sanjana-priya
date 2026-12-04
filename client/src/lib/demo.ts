import type { Journey } from "@shared/career";

export const demoJourney: Journey = {
  profile: {
    name: "Maya",
    education: "B.Des · 2nd year",
    goal: "Become a Product Designer",
    interests:
      "Thoughtful digital experiences, psychology, and solving everyday problems",
    skills: "Figma basics, visual design, creative thinking",
    hoursPerWeek: 6,
    targetDate: "2027-06-01",
    challenge: "Knowing what to focus on and building confidence",
  },
  plan: {
    focus: "Turn your curiosity into a small design project.",
    guidance:
      "You don’t need to learn everything at once. This week, practice seeing a product through someone else’s eyes. A small, thoughtful case study will take you further than another unfinished course.",
    generatedAt: new Date().toISOString(),
    milestones: [
      {
        id: "m1",
        title: "Find your foundations",
        description: "Get comfortable with the way designers think and work.",
        skill: "Design thinking",
        outcome: "A clear understanding of the design process",
      },
      {
        id: "m2",
        title: "Build your first case study",
        description: "Solve a real, small problem from research to prototype.",
        skill: "User research",
        outcome: "One end-to-end project you can explain confidently",
      },
      {
        id: "m3",
        title: "Make your work stand out",
        description:
          "Refine your craft and tell the story behind your decisions.",
        skill: "Visual design",
        outcome: "A thoughtful portfolio of two case studies",
      },
      {
        id: "m4",
        title: "Take your next big step",
        description:
          "Practice sharing your work and connecting with designers.",
        skill: "Communication",
        outcome: "A portfolio walkthrough and a personal outreach plan",
      },
    ],
    tasks: [
      {
        id: "t0",
        title: "Explore the product design process",
        description:
          "Map the stages of a design project and connect them to a product you enjoy.",
        minutes: 30,
        category: "Learn",
        milestoneId: "m1",
        steps: [
          "Read an overview of the design thinking process.",
          "Write one example for each stage using your favorite app.",
          "Save your notes in your journal.",
        ],
        done: true,
      },
      {
        id: "t1",
        title: "Look at an app with fresh eyes",
        description:
          "Pick an app you use every day. Notice what feels effortless—and what gets in the way.",
        minutes: 25,
        category: "Practice",
        milestoneId: "m1",
        steps: [
          "Choose an app and one task, like finding a song or ordering a meal.",
          "Walk through it and note three moments that feel easy or confusing.",
          "Sketch one small change and explain how it would help the user.",
        ],
        done: false,
      },
      {
        id: "t2",
        title: "Learn the basics of user research",
        description:
          "Understand how to ask better questions before jumping to solutions.",
        minutes: 40,
        category: "Learn",
        milestoneId: "m2",
        steps: [
          "Read the free introduction to user research on Nielsen Norman Group.",
          "Write five open-ended questions about a problem your classmates face.",
          "Avoid questions that lead someone toward your preferred answer.",
        ],
        done: false,
      },
      {
        id: "t3",
        title: "Make something small in Figma",
        description:
          "Bring one of your ideas to life with a simple, low-fidelity screen.",
        minutes: 45,
        category: "Build",
        milestoneId: "m2",
        steps: [
          "Open a new Figma file and create a mobile-sized frame.",
          "Use simple shapes and text to sketch your improved screen.",
          "Show it to a friend and write down one piece of feedback.",
        ],
        done: false,
      },
    ],
    skills: [
      { name: "Design thinking", level: 20, target: 80 },
      { name: "User research", level: 10, target: 75 },
      { name: "Visual design", level: 35, target: 85 },
      { name: "Communication", level: 30, target: 80 },
    ],
  },
  journal: [
    {
      id: "j1",
      text: "I realized that good design starts with understanding people, not making screens look pretty. I’m excited to try looking at my favorite app differently.",
      evidence: "",
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ],
  checkIns: [],
};
