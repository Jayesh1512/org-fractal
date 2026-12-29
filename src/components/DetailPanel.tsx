import type { Org, Team, Member, Task } from "../types";
import type { ActivityItem } from "../lib/api";
import { LiquidGauge, type Look } from "pulse-blood-ui/react";

/** The obsidian-gold theme for pulse pieces (shared shape with Header). */
const PULSE_LOOK: Look = {
  accent: "#D4AF37",
  bright: "#F4F4F5",
  text: "#F4F4F5",
  soft: "#3F3F46",
  muted: "#A1A1AA",
};
import {
  findMember,
  findTask,
  findTeam,
  memberOf,
  taskOwner,
  teamLead,
  leadFirstMembers,
  teamStats,
  memberStatusColor,
  memberStatusLabel,
  taskStatusLabel,
  withAlpha,
} from "../lib/utils";
import { statusColor } from "../lib/layout";

interface Props {
  org: Org;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onFocus: (id: string) => void;
  /** Real feed rows from the backend; absent when the API is down. */
  activity?: ActivityItem[];
}

export default function DetailPanel({
  org,
  selectedId,
  onSelect,
  onFocus,
  activity,
}: Props) {
  const team = selectedId ? findTeam(org, selectedId) : undefined;
  const member = selectedId ? findMember(org, selectedId) : undefined;
  const task = selectedId ? findTask(org, selectedId) : undefined;

  return (
    <aside className="flex w-[360px] shrink-0 flex-col border-l border-pewter2 bg-obsidian">
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-pewter2 px-4">
        <span className="text-[12px] font-semibold text-zinc-100">
          {team ? "Team" : member ? "Worker" : task ? "Task" : "Overview"}
        </span>
        {selectedId && (
          <button
            onClick={() => onFocus(selectedId)}
            className="border border-pewter2 bg-pewter px-2 py-0.5 text-[11px] text-zinc-300 transition-colors hover:border-gold hover:text-gold"
          >
            Focus
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {team ? (
          <TeamDetail org={org} team={team} onSelect={onSelect} onFocus={onFocus} />
        ) : member ? (
          <MemberDetail org={org} member={member} />
        ) : task ? (
          <TaskDetail org={org} task={task} />
        ) : (
          <Overview org={org} onSelect={onSelect} onFocus={onFocus} activity={activity} />
        )}
      </div>
    </aside>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2 mt-5 text-[11px] font-semibold text-zinc-400">{children}</h3>
  );
}

/* ---------- Team ---------- */

function TeamDetail({
  org,
  team,
  onSelect,
  onFocus,
}: {
  org: Org;
  team: Team;
  onSelect: (id: string) => void;
  onFocus: (id: string) => void;
}) {
  const s = teamStats(team);
  const lead = teamLead(team);
  return (
    <div className="px-4 py-4">
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 h-8 w-8 shrink-0"
          style={{ background: withAlpha(team.color, 0.16), boxShadow: `inset 0 0 0 1.5px ${team.color}` }}
        />
        <div className="min-w-0">
          <h2 className="truncate text-[17px] font-semibold text-zinc-100">
            {team.name}
          </h2>
          <p className="text-[12px] text-zinc-400">{team.tagline}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
            <span className="shrink-0 bg-gold px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-black">
              lead
            </span>
            <span className="truncate">{lead?.name ?? "no lead"}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-px border border-pewter2 bg-pewter2">
        <Stat label="people" value={s.people} />
        <Stat label="agents" value={s.agents} />
        <Stat label="tasks" value={s.tasks} />
        <Stat label="done" value={s.done} />
        <Stat label="blocked" value={s.blocked} />
        <Stat label="progress" value={`${s.avgProgress}%`} />
      </div>

      <SectionTitle>Members</SectionTitle>
      <div className="space-y-1">
        {leadFirstMembers(team).map((m) => {
          const pct = m.dailyGoal
            ? Math.round((m.dailyDone / m.dailyGoal) * 100)
            : 0;
          const isLead = lead?.id === m.id || m.role === "lead";
          return (
            <button
              key={m.id}
              onClick={() => {
                onSelect(m.id);
                onFocus(m.id);
              }}
              className={`flex w-full items-center gap-2.5 border px-2.5 py-2 text-left transition-colors ${
                isLead
                  ? "border-gold/70 bg-gold/10 hover:border-gold"
                  : "border-pewter2 bg-pewter hover:border-pewter3"
              }`}
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center text-[11px] font-semibold text-zinc-100"
                style={{ background: team.color }}
              >
                {m.type === "agent" ? "◆" : m.name[0]}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[12px] font-medium text-zinc-100">
                    {m.name}
                  </span>
                  {isLead ? (
                    <span className="shrink-0 bg-gold px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-black">
                      lead
                    </span>
                  ) : null}
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: memberStatusColor[m.status] }}
                  />
                </div>
                <div className="truncate text-[11px] text-zinc-400">{m.role}</div>
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="h-[3px] flex-1 overflow-hidden bg-pewter2">
                    <div className="h-full bg-gold" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-[10px] tabular-nums text-zinc-400">
                    {m.dailyDone}/{m.dailyGoal}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="bg-pewter px-2.5 py-2">
      <div className="text-[15px] font-semibold tabular-nums leading-none text-zinc-100">
        {value}
      </div>
      <div className="mt-1 text-[10px] leading-none text-zinc-400">{label}</div>
    </div>
  );
}

/* ---------- Member ---------- */

function MemberDetail({ org, member }: { org: Org; member: Member }) {
  const team = memberOf(org, member.id);
  const pct = member.dailyGoal
    ? Math.round((member.dailyDone / member.dailyGoal) * 100)
    : 0;
  return (
    <div className="px-4 py-4">
      <div className="flex items-start gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center text-[13px] font-semibold text-zinc-100"
          style={{ background: team?.color ?? "#52525B" }}
        >
          {member.type === "agent" ? "◆" : member.name[0]}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-[17px] font-semibold text-zinc-100">
              {member.name}
            </h2>
            <span className="border border-pewter2 bg-pewter px-1.5 py-px text-[10px] text-zinc-400">
              {member.type === "agent" ? "agent" : "person"}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
            <span>{member.role}</span>
            {member.role === "lead" ? (
              <span className="bg-gold px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-black">
                lead
              </span>
            ) : null}
            {team ? <span>{`· ${team.name}`}</span> : null}
          </div>
        </div>
        <span className="ml-auto flex items-center gap-1.5 border border-pewter2 bg-pewter px-2 py-1">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: memberStatusColor[member.status] }}
          />
          <span className="text-[11px] text-zinc-400">
            {memberStatusLabel[member.status]}
          </span>
        </span>
      </div>

      <div className="mt-4 border border-pewter2 bg-pewter p-3">
        <div className="text-[11px] text-zinc-400">current focus</div>
        <div className="mt-1 text-[13px] font-medium text-zinc-100">
          {member.currentFocus}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-3 border border-pewter2 bg-pewter p-3">
        <LiquidGauge value={pct} label={`${pct}%`} look={PULSE_LOOK} scale={0.25} />
        <div>
          <div className="text-[13px] font-medium text-zinc-100">Daily progress</div>
          <div className="text-[12px] text-zinc-400">
            {member.dailyDone} of {member.dailyGoal} tasks done today
          </div>
        </div>
      </div>

      <SectionTitle>Tasks · {member.tasks.length}</SectionTitle>
      <div className="space-y-1">
        {member.tasks.map((t) => (
          <TaskRow key={t.id} task={t} />
        ))}
      </div>
    </div>
  );
}

/* ---------- Task ---------- */

function TaskDetail({ org, task }: { org: Org; task: Task }) {
  const owner = taskOwner(org, task.id);
  const team = owner ? memberOf(org, owner.id) : undefined;
  return (
    <div className="px-4 py-4">
      <div className="flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{ background: statusColor[task.status] }}
        />
        <span className="text-[11px] text-zinc-400">
          {taskStatusLabel[task.status]}
        </span>
      </div>
      <h2 className="mt-1.5 text-[16px] font-semibold leading-snug text-zinc-100">
        {task.title}
      </h2>

      <div className="mt-4 grid grid-cols-2 gap-px border border-pewter2 bg-pewter2">
        <Stat label="priority" value={task.priority} />
        <Stat label="due" value={task.due} />
      </div>

      <div className="mt-3 border border-pewter2 bg-pewter p-3">
        <div className="text-[11px] text-zinc-400">progress</div>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-[4px] flex-1 overflow-hidden bg-pewter2">
            <div
              className="h-full bg-gold"
              style={{ width: `${task.progress}%` }}
            />
          </div>
          <span className="text-[12px] font-medium tabular-nums text-zinc-100">
            {task.progress}%
          </span>
        </div>
      </div>

      <div className="mt-2 border border-pewter2 bg-pewter p-3">
        <div className="text-[11px] text-zinc-400">owner</div>
        <div className="mt-1.5 flex items-center gap-2">
          <span
            className="flex h-6 w-6 items-center justify-center text-[10px] font-semibold text-zinc-100"
            style={{ background: team?.color ?? "#52525B" }}
          >
            {owner?.type === "agent" ? "◆" : (owner?.name[0] ?? "?")}
          </span>
          <span className="text-[12px] font-medium text-zinc-100">
            {owner?.name ?? "Unassigned"}
          </span>
        </div>
      </div>
    </div>
  );
}

function TaskRow({ task }: { task: Task }) {
  return (
    <div className="border border-pewter2 bg-pewter px-2.5 py-2">
      <div className="flex items-center gap-1.5">
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ background: statusColor[task.status] }}
        />
        <span className="flex-1 truncate text-[12px] font-medium text-zinc-100">
          {task.title}
        </span>
        <span className="text-[11px] tabular-nums text-zinc-400">{task.due}</span>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <div className="h-[3px] flex-1 overflow-hidden bg-pewter2">
          <div
            className="h-full bg-gold"
            style={{ width: `${task.progress}%` }}
          />
        </div>
        <span className="text-[10px] tabular-nums text-zinc-400">{task.progress}%</span>
      </div>
    </div>
  );
}

/* ---------- Overview ---------- */

function Overview({
  org,
  onSelect,
  onFocus,
  activity,
}: {
  org: Org;
  onSelect: (id: string) => void;
  onFocus: (id: string) => void;
  activity?: ActivityItem[];
}) {
  const totalTasks = org.teams.reduce(
    (a, t) => a + t.members.reduce((b, m) => b + m.tasks.length, 0),
    0
  );
  const done = org.teams.reduce(
    (a, t) =>
      a +
      t.members.reduce(
        (b, m) => b + m.tasks.filter((x) => x.status === "done").length,
        0
      ),
    0
  );
  const people = org.teams.reduce(
    (a, t) => a + t.members.filter((m) => m.type === "person").length,
    0
  );
  const agents = org.teams.reduce(
    (a, t) => a + t.members.filter((m) => m.type === "agent").length,
    0
  );

  return (
    <div className="px-4 py-4">
      <h2 className="text-[16px] font-semibold text-zinc-100">Organization</h2>
      <p className="mt-0.5 text-[12px] text-zinc-400">
        {org.teams.length} teams, {people} people and {agents} agents working at once.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-px border border-pewter2 bg-pewter2">
        <Stat label="total tasks" value={totalTasks} />
        <Stat label="done" value={done} />
      </div>

      <SectionTitle>Teams</SectionTitle>
      <div className="space-y-1">
        {org.teams.map((t) => {
          const s = teamStats(t);
          return (
            <button
              key={t.id}
              onClick={() => {
                onSelect(t.id);
                onFocus(t.id);
              }}
              className="flex w-full items-center gap-2 border border-pewter2 bg-pewter px-2.5 py-2 text-left transition-colors hover:border-pewter3"
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: t.color }} />
              <span className="flex-1 text-[12px] font-medium text-zinc-100">
                {t.name}
              </span>
              <span className="text-[11px] tabular-nums text-zinc-400">
                {s.people}p · {s.agents}a
              </span>
            </button>
          );
        })}
      </div>

      <SectionTitle>Activity stream</SectionTitle>
      <ActivityStream org={org} activity={activity} />
    </div>
  );
}

function ActivityStream({ org, activity }: { org: Org; activity?: ActivityItem[] }) {
  const lines: Array<{ time: string; text: string; tone: "ok" | "info" | "warn" }> = [];

  if (activity && activity.length > 0) {
    // Live rows from the backend's activity-feed module, newest first.
    const label = (message: string) =>
      message
        .replace(/\bmem[-_][A-Za-z0-9_-]+\b/g, (id) => findMember(org, id)?.name ?? id)
        .replace(/\bteam-[a-z0-9-]+\b/g, (id) => findTeam(org, id)?.name ?? id);
    activity.forEach((item) => {
      lines.push({
        time: new Date(item.ts).toTimeString().slice(0, 5),
        text: label(item.message),
        tone: item.kind.includes("blocked") ? "warn" : "info",
      });
    });
  } else if (!activity) {
    // Offline fallback: derived lines from the Org, as before.
    const now = new Date();
    const fmt = (d: Date) => d.toTimeString().slice(0, 5);
    org.teams.forEach((t, ti) => {
      t.members.slice(0, 2).forEach((m, mi) => {
        const tk = m.tasks.find((x) => x.status === "in-progress") ?? m.tasks[0];
        if (tk) {
          lines.push({
            time: fmt(new Date(now.getTime() - (ti * 9 + mi * 3) * 60000)),
            text: `${m.name} · ${tk.title.toLowerCase()}`,
            tone: tk.status === "blocked" ? "warn" : mi === 0 ? "ok" : "info",
          });
        }
      });
    });
  }

  return (
    <div className="border border-pewter2 bg-[#101013] p-3 font-mono text-[11px] leading-relaxed">
      {lines.map((l, i) => (
        <div key={i} className="flex gap-2">
          <span className="shrink-0 text-zinc-500">{l.time}</span>
          <span
            className={
              l.tone === "ok"
                ? "text-zinc-200"
                : l.tone === "warn"
                ? "text-zinc-200"
                : "text-zinc-400"
            }
          >
            {l.text}
          </span>
        </div>
      ))}
      <div className="mt-1 flex gap-2">
        <span className="shrink-0 text-zinc-500">
          {new Date().toTimeString().slice(0, 5)}
        </span>
        <span className="text-gold">▍</span>
      </div>
    </div>
  );
}
