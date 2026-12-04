export type StudentProfile = {
  name: string;
  education: string;
  goal: string;
  interests: string;
  skills: string;
  hoursPerWeek: number;
  targetDate: string;
  challenge: string;
};

export type CareerTask = {
  id: string;
  title: string;
  description: string;
  minutes: number;
  category: string;
  milestoneId: string;
  steps: string[];
  done: boolean;
  evidence?: string;
};
export type Milestone = {
  id: string;
  title: string;
  description: string;
  skill: string;
  outcome: string;
  archived?: boolean;
};
export type CareerPlan = {
  focus: string;
  guidance: string;
  needsRefresh?: boolean;
  milestones: Milestone[];
  tasks: CareerTask[];
  skills: { name: string; level: number; target: number }[];
  generatedAt: string;
};
export type JournalEntry = {
  id: string;
  text: string;
  evidence: string;
  createdAt: string;
};
export type CheckIn = {
  id: string;
  mood: string;
  blocker: string;
  note: string;
  createdAt: string;
};
export type Journey = {
  profile: StudentProfile;
  plan: CareerPlan | null;
  journal: JournalEntry[];
  checkIns: CheckIn[];
};
