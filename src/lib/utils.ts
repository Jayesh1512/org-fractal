import type { Org, Team, Member, Task } from "../types";

export function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function filterOrg(
  org: Org,
  showPeople: boolean,
  showAgents: boolean
): Org {
  return {
    ...org,
    teams: org.teams.map((t) => ({
      ...t,
      members: t.members.filter((m) =>
        m.type === "person" ? showPeople : showAgents
      ),
    })),
  };
}

export function findTeam(org: Org, id: string): Team | undefined {
  return org.teams.find((t) => t.id === id);
}

/**
 * The team's lead member. The live API sends team.lead as a member id; the
 * bundled demo data uses a display name, so match id first, then name, then
 * the first member whose role is "lead".
 */
export function teamLead(team: Team): Member | undefined {
  const raw = (team.lead ?? "").trim();
  if (raw) {
    const byId = team.members.find((m) => m.id === raw);
    if (byId) return byId;
    const byName = team.members.find((m) => m.name === raw);
    if (byName) return byName;
  }
  return team.members.find((m) => m.role === "lead");
}

/** The team's members with the lead / manager first, then everyone else in their existing order. */
export function leadFirstMembers(team: Team): Member[] {
  const lead = teamLead(team);
  if (!lead) return team.members;
  return [lead, ...team.members.filter((m) => m.id !== lead.id)];
}

export function findMember(org: Org, id: string): Member | undefined {
  for (const t of org.teams) {
    const m = t.members.find((x) => x.id === id);
    if (m) return m;
  }
  return undefined;
}

export function findTask(org: Org, id: string): Task | undefined {
  for (const t of org.teams) {
    for (const m of t.members) {
      const tk = m.tasks.find((x) => x.id === id);
      if (tk) return tk;
    }
  }
  return undefined;
}

export function memberOf(org: Org, memberId: string): Team | undefined {
  return org.teams.find((t) => t.members.some((m) => m.id === memberId));
}

export function taskOwner(org: Org, taskId: string): Member | undefined {
  for (const t of org.teams) {
    for (const m of t.members) {
      if (m.tasks.some((x) => x.id === taskId)) return m;
    }
  }
  return undefined;
}

export interface TeamStats {
  people: number;
  agents: number;
  tasks: number;
  done: number;
  inProgress: number;
  blocked: number;
  avgProgress: number;
}

export function teamStats(t: Team): TeamStats {
  const people = t.members.filter((m) => m.type === "person").length;
  const agents = t.members.filter((m) => m.type === "agent").length;
  const tasks = t.members.reduce((a, m) => a + m.tasks.length, 0);
  const done = t.members.reduce(
    (a, m) => a + m.tasks.filter((x) => x.status === "done").length,
    0
  );
  const inProgress = t.members.reduce(
    (a, m) => a + m.tasks.filter((x) => x.status === "in-progress").length,
    0
  );
  const blocked = t.members.reduce(
    (a, m) => a + m.tasks.filter((x) => x.status === "blocked").length,
    0
  );
  const avgProgress = tasks ? Math.round((done / tasks) * 100) : 0;
  return { people, agents, tasks, done, inProgress, blocked, avgProgress };
}

export const memberStatusLabel: Record<string, string> = {
  active: "Active",
  busy: "Busy",
  idle: "Idle",
  offline: "Offline",
};

export const memberStatusColor: Record<string, string> = {
  active: "#D4AF37",
  busy: "#A1A1AA",
  idle: "#71717A",
  offline: "#3F3F46",
};

export const taskStatusLabel: Record<string, string> = {
  todo: "To do",
  "in-progress": "In progress",
  review: "In review",
  done: "Done",
  blocked: "Blocked",
};
