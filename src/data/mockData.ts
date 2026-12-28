import type { Org, Team, Member, Task, TaskPriority, TaskStatus } from "../types";

let seq = 0;
const id = (p: string) => `${p}-${++seq}`;

function task(
  owner: string,
  title: string,
  opts: Partial<Omit<Task, "id" | "title" | "owner">> = {}
): Task {
  return {
    id: id("t"),
    owner,
    title,
    progress: opts.progress ?? 0,
    status: opts.status ?? "todo",
    priority: opts.priority ?? "medium",
    due: opts.due ?? "today",
  };
}

const p: TaskPriority[] = ["low", "medium", "high", "critical"];
const s: TaskStatus[] = ["todo", "in-progress", "review", "done", "blocked"];

function makeTasks(owner: string, count: number, seed: number): Task[] {
  const labels = [
    "Draft outreach sequence",
    "Research target account",
    "Build enrichment dossier",
    "Score new leads",
    "Reply to inbound thread",
    "Verify contact data",
    "Write follow-up note",
    "Run pipeline sweep",
    "Review flagged account",
    "Prepare weekly digest",
    "Sync CRM records",
    "Approve drafted message",
    "Map decision makers",
    "Annotate call notes",
    "Schedule discovery call",
    "Backfill company roles",
    "Monitor deliverability",
    "Curate source list",
    "Triage support queue",
    "Ship dashboard widget",
  ];
  const arr = Array.from({ length: count }, (_, i) => {
    const pri = p[(seed + i * 3) % p.length];
    const st = s[(seed * 3 + i * 2) % s.length];
    const progress =
      st === "done" ? 100 : st === "todo" ? 0 : Math.round(((seed + i * 13) % 85) + 10);
    return task(owner, labels[(seed + i * 11) % labels.length], {
      progress,
      status: st,
      priority: pri,
      due: ["today", "2h", "tomorrow", "Fri", "Mon"][(seed + i) % 5],
    });
  });
  // Guarantee at least one finished task so "today" reads as underway.
  if (arr.length > 1 && !arr.some((x) => x.status === "done")) {
    arr[0] = { ...arr[0], status: "done", progress: 100 };
  }
  return arr;
}

function member(
  teamId: string,
  type: "person" | "agent",
  name: string,
  handle: string,
  role: string,
  status: Member["status"],
  focus: string,
  taskCount: number,
  seed: number
): Member {
  const mId = id("m");
  const tasks = makeTasks(mId, taskCount, seed);
  const goal = tasks.length;
  const done = tasks.filter((t) => t.status === "done").length;
  return {
    id: mId,
    type,
    name,
    handle,
    role,
    status,
    currentFocus: focus,
    dailyGoal: goal,
    dailyDone: done,
    tasks,
  };
}

const people: Array<[string, string, string, string]> = [
  ["Ravi", "@ravi", "Team lead", "Outbound pipeline"],
  ["Jordan Cole", "@jordan-cole", "Team lead", "Data enrichment"],
  ["Sam Whitaker", "@sam-whitaker", "Team lead", "Infrastructure"],
  ["Maya", "@maya", "Sourcer", "Account research"],
  ["Diego", "@diego", "Outreach", "Reply triage"],
  ["Priya", "@priya", "Researcher", "Dossier build"],
  ["Aisha", "@aisha", "Engineer", "Webhook retries"],
];

const agents: Array<[string, string, string, string]> = [
  ["sourcer", "@sourcer", "Source Hunter", "ICP sourcing"],
  ["researcher", "@researcher", "Company Hunter", "Dossier enrichment"],
  ["messenger", "@messenger", "Messenger", "Draft outreach"],
  ["replier", "@replier", "Replier", "Inbox replies"],
  ["digest", "@digest", "Digest", "Daily summary"],
  ["mgr", "@mgr", "Pipeline Watcher", "Stuck alerts"],
];

function team(
  name: string,
  tagline: string,
  color: string,
  lead: string,
  peopleIdxs: number[],
  agentIdxs: number[],
  seed: number
): Team {
  const members: Member[] = [];
  peopleIdxs.forEach((idx, i) => {
    const [n, h, r, f] = people[idx];
    members.push(
      member(
        name,
        "person",
        n,
        h,
        r,
        (["active", "busy", "idle"] as Member["status"][])[(i + seed) % 3],
        f,
        3 + ((i + seed) % 3),
        seed + i
      )
    );
  });
  agentIdxs.forEach((idx, i) => {
    const [n, h, r, f] = agents[idx];
    members.push(
      member(name, "agent", n, h, r, "active", f, 3 + ((i + seed) % 3), seed + i + 20)
    );
  });
  return { id: id("team"), name, tagline, color, lead, members };
}

const org: Org = {
  name: "AntSeed Operations",
  teams: [
    team("Ravi", "Outbound pipeline", "#52525B", "Ravi", [0, 3], [0, 1], 1),
    team("Inbound", "Data and enrichment", "#47474E", "Jordan Cole", [1, 5], [2, 3], 2),
    team("Outbound Team", "Infrastructure", "#3C3C43", "Sam Whitaker", [2, 4, 6], [4, 5], 3),
  ],
};

export { org };
