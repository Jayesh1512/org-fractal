import type { Org, Member } from "../types";
import { teamLead, leadFirstMembers } from "./utils";

export type MapNodeKind = "org" | "team" | "person" | "agent" | "task";

export interface MapNode {
  id: string;
  kind: MapNodeKind;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
  parentId: string | null;
  color: string;
  teamId: string | null;
  memberId: string | null;
  taskId: string | null;
  value: number;
  progress?: number;
  status?: string;
  type?: "person" | "agent";
  /** True for the team's lead / manager member node. */
  isLead?: boolean;
}

const priorityWeight: Record<string, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

function memberValue(m: Member): number {
  return m.tasks.reduce((a, tk) => a + (priorityWeight[tk.priority] ?? 2), 0);
}

/** Every member keeps a minimum share of the column, so members without
 *  tasks (freshly added agents, monitors) still render as visible blocks
 *  instead of collapsing to zero height. */
const MIN_MEMBER_VALUE = 2;

function memberShare(m: Member): number {
  return Math.max(memberValue(m), MIN_MEMBER_VALUE);
}

// Layout constants (px)
const MARGIN = 18; // around the whole map
const TEAM_GAP = 14; // between team columns
const HEADER = 52; // team header strip (name + tagline)
const SIDE_PAD = 14; // inside team, around members
const MEMBER_GAP = 10; // between member blocks
const TASK_PAD = 6; // inside member, around tasks
const TASK_GAP = 5; // between task blocks

export function computeLayout(
  org: Org,
  width: number,
  height: number
): MapNode[] {
  const nodes: MapNode[] = [];
  const nTeams = org.teams.length;
  const colW =
    nTeams > 0 ? (width - 2 * MARGIN - (nTeams - 1) * TEAM_GAP) / nTeams : 0;
  const teamH = height - 2 * MARGIN;

  org.teams.forEach((t, ti) => {
    const tx = MARGIN + ti * (colW + TEAM_GAP);
    const ty = MARGIN;

    nodes.push({
      id: t.id,
      kind: "team",
      name: t.name,
      x: tx,
      y: ty,
      w: colW,
      h: teamH,
      depth: 1,
      parentId: "org",
      color: t.color,
      teamId: t.id,
      memberId: null,
      taskId: null,
      value: t.members.reduce((a, m) => a + memberValue(m), 0),
    });

    const teamValue = t.members.reduce((a, m) => a + memberShare(m), 0) || 1;
    const leadId = teamLead(t)?.id ?? null;
    const areaTop = ty + HEADER;
    const areaBottom = ty + teamH - SIDE_PAD;
    const areaH = areaBottom - areaTop;
    const gaps = Math.max(0, (t.members.length - 1) * MEMBER_GAP);
    const usable = Math.max(0, areaH - gaps);

    let cy = areaTop;
    leadFirstMembers(t).forEach((m) => {
      const mv = memberShare(m);
      const mh = usable * (mv / teamValue);
      const mx = tx + SIDE_PAD;
      const mw = colW - SIDE_PAD * 2;
      const progress =
        m.dailyGoal > 0 ? Math.round((m.dailyDone / m.dailyGoal) * 100) : 0;

      nodes.push({
        id: m.id,
        kind: m.type,
        name: m.name,
        x: mx,
        y: cy,
        w: mw,
        h: mh,
        depth: 2,
        parentId: t.id,
        color: t.color,
        teamId: t.id,
        memberId: m.id,
        taskId: null,
        value: mv,
        progress,
        type: m.type,
        isLead: m.id === leadId || m.role === "lead",
      });

      // tasks laid out horizontally inside the member
      const innerW = mw - TASK_PAD * 2;
      const totalTaskValue =
        m.tasks.reduce((a, tk) => a + (priorityWeight[tk.priority] ?? 2), 0) || 1;
      const taskGaps = Math.max(0, (m.tasks.length - 1) * TASK_GAP);
      const usableW = Math.max(0, innerW - taskGaps);
      let cx = mx + TASK_PAD;
      m.tasks.forEach((tk) => {
        const tkv = priorityWeight[tk.priority] ?? 2;
        const tw = usableW * (tkv / totalTaskValue);
        nodes.push({
          id: tk.id,
          kind: "task",
          name: tk.title,
          x: cx,
          y: cy + TASK_PAD,
          w: tw,
          h: mh - TASK_PAD * 2,
          depth: 3,
          parentId: m.id,
          color: t.color,
          teamId: t.id,
          memberId: m.id,
          taskId: tk.id,
          value: tkv,
          progress: tk.progress,
          status: tk.status,
        });
        cx += tw + TASK_GAP;
      });

      cy += mh + MEMBER_GAP;
    });
  });

  return nodes;
}

export const statusColor: Record<string, string> = {
  todo: "#3F3F46",
  "in-progress": "#E4E4E7",
  review: "#A1A1AA",
  done: "#D4AF37",
  blocked: "#D4AF37",
};
