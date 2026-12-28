import type { Org } from "../types";
import { PulseLoader, type Look } from "pulse-blood-ui/react";

interface Props {
  org: Org;
  focusLabel: string;
  live: boolean;
}

/** One shared look: the obsidian-gold theme, handed to every pulse piece. */
const LOOK: Look = {
  accent: "#D4AF37",
  bright: "#F4F4F5",
  text: "#F4F4F5",
  soft: "#3F3F46",
  muted: "#A1A1AA",
};

function Stat({ value, label, accent }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className="flex flex-col leading-none">
      <span
        className={`text-[15px] font-semibold tabular-nums ${
          accent ? "text-gold" : "text-zinc-100"
        }`}
      >
        {value}
      </span>
      <span className="mt-0.5 text-[11px] text-zinc-400">{label}</span>
    </div>
  );
}

export default function Header({ org, focusLabel, live }: Props) {
  const people = org.teams.reduce(
    (a, t) => a + t.members.filter((m) => m.type === "person").length,
    0
  );
  const agents = org.teams.reduce(
    (a, t) => a + t.members.filter((m) => m.type === "agent").length,
    0
  );
  const running = org.teams.reduce(
    (a, t) =>
      a +
      t.members.reduce(
        (b, m) => b + m.tasks.filter((x) => x.status === "in-progress").length,
        0
      ),
    0
  );

  return (
    <header className="flex h-14 shrink-0 items-center gap-6 border-b border-pewter2 bg-obsidian px-5">
      <div className="flex items-center gap-2.5">
        <span className="h-3.5 w-3.5 bg-gold" />
        <div className="leading-none">
          <div className="text-[15px] font-semibold tracking-tight text-zinc-100">
            {org.name}
          </div>
          <div className="mt-1 text-[11px] text-zinc-400">
            multi-team operations map
          </div>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-5">
        <Stat value={String(org.teams.length)} label="teams" />
        <span className="h-6 w-px bg-pewter2" />
        <Stat value={String(people)} label="people" />
        <span className="h-6 w-px bg-pewter2" />
        <Stat value={String(agents)} label="agents" />
        <span className="h-6 w-px bg-pewter2" />
        <Stat value={String(running)} label="running" accent />
        <span className="h-6 w-px bg-pewter2" />
        <div className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold text-zinc-100">{focusLabel}</span>
          <span className="mt-0.5 text-[11px] text-zinc-400">focus</span>
        </div>
      </div>

      <div
        className={`flex items-center gap-2 transition-opacity ${
          live ? "" : "opacity-30"
        }`}
      >
        <PulseLoader label="live" look={LOOK} scale={0.14} />
        <span className="text-[11px] text-zinc-400">{live ? "live" : "stale"}</span>
      </div>
    </header>
  );
}
