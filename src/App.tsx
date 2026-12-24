import { useMemo, useState } from "react";
import { org as seedOrg } from "./data/mockData";
import { filterOrg, findMember, findTeam, memberOf } from "./lib/utils";
import Header from "./components/Header";
import TeamList from "./components/TeamList";
import FractalMap from "./components/FractalMap";
import DetailPanel from "./components/DetailPanel";

export default function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [showPeople, setShowPeople] = useState(true);
  const [showAgents, setShowAgents] = useState(true);

  const org = useMemo(
    () => filterOrg(seedOrg, showPeople, showAgents),
    [showPeople, showAgents]
  );

  const focusLabel = useMemo(() => {
    if (!selectedId) return "all";
    const team = findTeam(seedOrg, selectedId);
    if (team) return team.name;
    const member = findMember(seedOrg, selectedId);
    if (member) return memberOf(seedOrg, selectedId)?.name ?? member.name;
    return "all";
  }, [selectedId]);

  function handleSelect(id: string | null) {
    setSelectedId(id);
  }

  function handleFocus(id: string) {
    setFocusId(id);
  }

  const totalDone = org.teams.reduce(
    (a, t) =>
      a +
      t.members.reduce(
        (b, m) => b + m.tasks.filter((x) => x.status === "done").length,
        0
      ),
    0
  );
  const totalTasks = org.teams.reduce(
    (a, t) => a + t.members.reduce((b, m) => b + m.tasks.length, 0),
    0
  );

  return (
    <div className="flex h-full flex-col">
      <Header org={org} focusLabel={focusLabel} />

      <div className="flex min-h-0 flex-1">
        <TeamList
          org={org}
          selectedId={selectedId}
          onSelect={handleSelect}
          onFocus={handleFocus}
        />

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-10 shrink-0 items-center justify-between border-b border-pewter2 bg-obsidian px-4">
            <div className="flex items-baseline gap-3">
              <span className="text-[12px] font-semibold text-zinc-100">
                Operations map
              </span>
              <span className="text-[11px] text-zinc-400">
                wheel to zoom, drag to pan
              </span>
            </div>

            <div className="flex items-center gap-1">
              <Toggle
                active={showPeople}
                onClick={() => setShowPeople((v) => !v)}
                label="People"
                shape="circle"
              />
              <Toggle
                active={showAgents}
                onClick={() => setShowAgents((v) => !v)}
                label="Agents"
                shape="diamond"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1">
            <FractalMap
              org={org}
              selectedId={selectedId}
              onSelect={handleSelect}
              focusId={focusId}
              onFocusConsumed={() => setFocusId(null)}
            />
          </div>
        </main>

        <DetailPanel
          org={org}
          selectedId={selectedId}
          onSelect={handleSelect}
          onFocus={handleFocus}
        />
      </div>

      <footer className="flex h-8 shrink-0 items-center gap-4 border-t border-pewter2 bg-obsidian px-4 text-[11px] text-zinc-300">
        <span className="tabular-nums">{org.teams.length} teams</span>
        <span className="tabular-nums">{totalTasks} tasks</span>
        <span className="tabular-nums text-gold">{totalDone} done</span>
        <span className="ml-auto">click a node to inspect, double-click to zoom</span>
      </footer>
    </div>
  );
}

function Toggle({
  active,
  onClick,
  label,
  shape,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  shape: "circle" | "diamond";
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-medium transition-colors ${
        active
          ? "border-gold text-gold"
          : "border-pewter2 text-zinc-400 hover:border-pewter3 hover:text-zinc-200"
      }`}
    >
      <span
        className={
          shape === "circle"
            ? "h-1.5 w-1.5 rounded-full"
            : "h-1.5 w-1.5 rotate-45"
        }
        style={{ background: active ? "#D4AF37" : "currentColor" }}
      />
      {label}
    </button>
  );
}
