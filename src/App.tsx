import { useEffect, useMemo, useRef, useState } from "react";
import { org as seedOrg } from "./data/mockData";
import { getActivity, getOrg, type ActivityItem } from "./lib/api";
import { filterOrg, findMember, findTeam, memberOf } from "./lib/utils";
import Header from "./components/Header";
import TeamList from "./components/TeamList";
import FractalMap from "./components/FractalMap";
import DetailPanel from "./components/DetailPanel";

const POLL_MS = 5000;

export default function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [showPeople, setShowPeople] = useState(true);
  const [showAgents, setShowAgents] = useState(true);
  const [fetchedOrg, setFetchedOrg] = useState(seedOrg);
  const [activity, setActivity] = useState<ActivityItem[] | undefined>(undefined);
  const [live, setLive] = useState(false);
  /** True once real data has arrived. After that, a failed poll keeps the
   *  last good org on screen instead of tearing the page back to demo data. */
  const [everLive, setEverLive] = useState(false);
  /** A slow response must not stack up behind the next one. */
  const inFlight = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      if (inFlight.current) return;
      inFlight.current = true;
      try {
        const [nextOrg, feed] = await Promise.all([
          getOrg(),
          // A feed failure must not demote a working org to demo mode.
          getActivity(10).catch(() => null),
        ]);
        if (cancelled) return;
        setFetchedOrg(nextOrg);
        setActivity(feed ? feed.items : undefined);
        setLive(true);
        setEverLive(true);
      } catch {
        if (cancelled) return;
        // Keep the last good org and activity. Only mark the connection dead.
        setLive(false);
      } finally {
        inFlight.current = false;
      }
    }

    poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      // Unblock a poll that is still in flight, so a remount (React
      // StrictMode double-runs effects in dev) is not ignored by the guard.
      inFlight.current = false;
      window.clearInterval(timer);
    };
  }, []);

  const org = useMemo(
    () => filterOrg(fetchedOrg, showPeople, showAgents),
    [fetchedOrg, showPeople, showAgents]
  );

  const focusLabel = useMemo(() => {
    if (!selectedId) return "all";
    const team = findTeam(fetchedOrg, selectedId);
    if (team) return team.name;
    const member = findMember(fetchedOrg, selectedId);
    if (member) return memberOf(fetchedOrg, selectedId)?.name ?? member.name;
    return "all";
  }, [fetchedOrg, selectedId]);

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
      <Header org={org} focusLabel={focusLabel} live={live} />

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
              {!live && !everLive && (
                <span className="border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-500">
                  live data unavailable — showing demo data
                </span>
              )}
              {!live && everLive && (
                <span className="border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-500">
                  connection lost — last known data
                </span>
              )}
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
          activity={activity}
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
