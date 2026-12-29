import type { Org } from "../types";
import { teamLead, leadFirstMembers, teamStats, withAlpha } from "../lib/utils";

interface Props {
  org: Org;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onFocus: (id: string) => void;
}

export default function TeamList({ org, selectedId, onSelect, onFocus }: Props) {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-pewter2 bg-obsidian">
      <div className="px-4 pt-3 pb-1.5">
        <h2 className="text-[13px] font-semibold text-zinc-100">Teams</h2>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-2">
        {org.teams.map((t) => {
          const s = teamStats(t);
          const lead = teamLead(t);
          const active = selectedId === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                onSelect(t.id);
                onFocus(t.id);
              }}
              className={`group mb-1.5 w-full border bg-pewter px-3 py-2.5 text-left transition-colors ${
                active ? "border-gold" : "border-pewter2 hover:border-pewter3"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0"
                  style={{ background: t.color }}
                />
                <span className="truncate text-[13px] font-semibold text-zinc-100">
                  {t.name}
                </span>
                <span className="ml-auto text-[11px] tabular-nums text-zinc-300">
                  {s.people + s.agents}
                </span>
              </div>
              <div className="mt-0.5 truncate text-left text-[11px] text-zinc-300">
                {t.tagline}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-left text-[11px]">
                <span className="shrink-0 bg-gold px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-black">
                  lead
                </span>
                <span className="truncate text-zinc-200">{lead?.name ?? "no lead"}</span>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <div className="h-[3px] flex-1 overflow-hidden bg-pewter2">
                  <div className="h-full bg-gold" style={{ width: `${s.avgProgress}%` }} />
                </div>
                <span className="text-[11px] tabular-nums text-zinc-300">
                  {s.avgProgress}%
                </span>
              </div>

              <div className="mt-2 flex items-center gap-2 text-[11px] text-zinc-300">
                <span className="tabular-nums">
                  {s.done}/{s.tasks} done
                </span>
                {s.blocked > 0 && (
                  <span className="tabular-nums text-zinc-300">
                    {s.blocked} blocked
                  </span>
                )}
                <span className="ml-auto flex">
                  {leadFirstMembers(t).slice(0, 5).map((m) => (
                    <span
                      key={m.id}
                      className="ml-0.5 h-2 w-2 first:ml-0"
                      style={{ background: withAlpha(t.color, 0.85) }}
                      title={m.name}
                    />
                  ))}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <Legend />
    </aside>
  );
}

function Legend() {
  const rows: Array<{ swatch: React.ReactNode; label: string }> = [
    { swatch: <span className="h-2.5 w-2.5 bg-pewter3" />, label: "Person" },
    {
      swatch: (
        <span className="relative h-2.5 w-2.5 bg-pewter3">
          <span className="absolute right-0 top-0 h-[3px] w-[3px] bg-gold" />
        </span>
      ),
      label: "Agent",
    },
    { swatch: <span className="h-2.5 w-2.5 bg-gold" />, label: "Done" },
    { swatch: <span className="h-2.5 w-2.5 border-2 border-gold bg-transparent" />, label: "Team lead" },
    { swatch: <span className="h-2.5 w-2.5 bg-zinc-200" />, label: "In progress" },
    {
      swatch: (
        <span className="h-2.5 w-2.5 border border-dashed border-gold bg-transparent" />
      ),
      label: "Blocked",
    },
    { swatch: <span className="h-2.5 w-2.5 bg-zinc-400" />, label: "In review" },
  ];

  return (
    <div className="border-t border-pewter2 px-4 py-3">
      <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-1.5">
            {r.swatch}
            <span className="truncate text-[11px] text-zinc-300">{r.label}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 border-t border-pewter2 pt-2 text-[11px] leading-snug text-zinc-300">
        A gold bar shows daily progress. Zoom in to reveal tasks.
      </p>
    </div>
  );
}
