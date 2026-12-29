export type EntityKind = "org" | "team" | "person" | "agent" | "task";

export type TaskStatus = "todo" | "in-progress" | "review" | "done" | "blocked";
export type TaskPriority = "low" | "medium" | "high" | "critical";
export type MemberStatus = "active" | "busy" | "idle" | "offline";

export interface Task {
  id: string;
  title: string;
  progress: number; // 0..100
  status: TaskStatus;
  priority: TaskPriority;
  due: string; // short label like "2h" or "Fri"
  owner: string; // member id
}

export interface Member {
  id: string;
  type: "person" | "agent";
  name: string;
  handle: string;
  role: string;
  status: MemberStatus;
  currentFocus: string;
  dailyGoal: number; // number of tasks planned today
  dailyDone: number; // number of tasks completed today
  tasks: Task[];
}

export interface Team {
  id: string;
  name: string;
  tagline: string;
  color: string;
  /** Member id of the team's lead from /api/org (bundled demo data uses the display name). */
  lead: string;
  members: Member[];
}

export interface Org {
  name: string;
  teams: Team[];
}
