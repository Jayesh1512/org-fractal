import { useEffect, useMemo, useRef, useState } from "react";
import { select, zoom, zoomIdentity, type ZoomBehavior } from "d3";
import type { Org } from "../types";
import { computeLayout, statusColor, type MapNode } from "../lib/layout";
import { withAlpha } from "../lib/utils";

interface Props {
  org: Org;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  focusId: string | null;
  onFocusConsumed: () => void;
}

interface TooltipState {
  node: MapNode;
  x: number;
  y: number;
}

/** Wrap a member name into lines that fit the card width at this font size. */
function wrapLabel(name: string, maxWidth: number, fontSize: number): string[] {
  const words = name.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length * fontSize * 0.56 <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export default function FractalMap({
  org,
  selectedId,
  onSelect,
  focusId,
  onFocusConsumed,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomBehaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [size, setSize] = useState({ w: 900, h: 640 });
  const [scale, setScale] = useState(1);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const nodes = useMemo(
    () => computeLayout(org, size.w, size.h),
    [org, size.w, size.h]
  );

  useEffect(() => {
    const svg = select(svgRef.current!);
    const g = select(gRef.current!);
    const zb = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.15, 12])
      .on("zoom", (event) => {
        g.attr("transform", event.transform.toString());
        const k = Math.round(event.transform.k * 20) / 20;
        setScale((prev) => (prev === k ? prev : k));
      });
    svg.call(zb).on("dblclick.zoom", null);
    zoomBehaviorRef.current = zb;
    return () => {
      svg.on(".zoom", null);
    };
  }, []);

  useEffect(() => {
    const svg = select(svgRef.current!);
    const zb = zoomBehaviorRef.current;
    if (zb) svg.call(zb.transform, zoomIdentity);
  }, [size.w, size.h]);

  const lastFocusRef = useRef<string | null>(null);
  useEffect(() => {
    if (!focusId || focusId === lastFocusRef.current) return;
    lastFocusRef.current = focusId;
    const n = nodes.find((x) => x.id === focusId);
    if (n) zoomTo(n);
    onFocusConsumed();
  }, [focusId, nodes]);

  function zoomTo(node: MapNode) {
    const svg = select(svgRef.current!);
    const zb = zoomBehaviorRef.current;
    if (!zb || node.w === 0 || node.h === 0) return;
    const cx = node.x + node.w / 2;
    const cy = node.y + node.h / 2;
    const scale = Math.max(
      0.3,
      Math.min(9, (Math.min(size.w, size.h) / Math.max(node.w, node.h)) * 1.1)
    );
    const tx = size.w / 2 - scale * cx;
    const ty = size.h / 2 - scale * cy;
    svg
      .transition()
      .duration(480)
      .call(zb.transform, zoomIdentity.translate(tx, ty).scale(scale));
  }

  function fitAll() {
    const svg = select(svgRef.current!);
    const zb = zoomBehaviorRef.current;
    if (zb) svg.transition().duration(480).call(zb.transform, zoomIdentity);
  }

  function zoomBy(factor: number) {
    const svg = select(svgRef.current!);
    const zb = zoomBehaviorRef.current;
    if (zb) svg.transition().duration(300).call(zb.scaleBy, factor);
  }

  function handleMouseMove(e: React.MouseEvent, node: MapNode) {
    const rect = containerRef.current!.getBoundingClientRect();
    setTooltip({
      node,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  }

  const visibleNodes = nodes.filter((n) => n.kind !== "org");

  return (
    <div
      ref={containerRef}
      className="dot-grid relative h-full w-full overflow-hidden"
    >
      <svg
        ref={svgRef}
        className="h-full w-full"
        onMouseLeave={() => {
          setHoverId(null);
          setTooltip(null);
        }}
        onClick={(e) => {
          if (e.target === svgRef.current || e.target === gRef.current) {
            onSelect(null);
          }
        }}
      >
        <g ref={gRef}>
          {/* team blocks */}
          {visibleNodes
            .filter((n) => n.kind === "team")
            .map((n) => (
              <rect
                key={n.id}
                x={n.x}
                y={n.y}
                width={n.w}
                height={n.h}
                fill={withAlpha(n.color, 0.30)}
                stroke="#52525B"
                strokeWidth={1.5}
              />
            ))}

          {/* member blocks */}
          {visibleNodes
            .filter((n) => n.kind === "person" || n.kind === "agent")
            .map((n) => {
              const isAgent = n.kind === "agent";
              const isLead = !!n.isLead;
              const isSelected = n.id === selectedId;
              const isHover = n.id === hoverId;
              const progress = n.progress ?? 0;
              return (
                <g
                  key={n.id}
                  style={{ cursor: "pointer" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(n.id);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    zoomTo(n);
                  }}
                  onMouseEnter={() => setHoverId(n.id)}
                  onMouseLeave={() => setHoverId(null)}
                  onMouseMove={(e) => handleMouseMove(e, n)}
                >
                  <rect
                    x={n.x}
                    y={n.y}
                    width={n.w}
                    height={n.h}
                    fill={isAgent ? withAlpha(n.color, 0.85) : n.color}
                    stroke={isLead ? "#D4AF37" : "rgba(244,244,245,0.30)"}
                    strokeWidth={isLead ? 2.5 : 1.5}
                  />

                  {/* progress bar */}
                  {n.h > 18 && n.w > 10 && (
                    <rect
                      x={n.x + 1}
                      y={n.y + n.h - 4}
                      width={Math.max(0, (n.w - 2) * (progress / 100))}
                      height={3}
                      fill="#D4AF37"
                    />
                  )}

                  {/* agent badge */}
                  {isAgent && n.h > 14 && n.w > 14 && (
                    <rect
                      x={n.x + n.w - 8}
                      y={n.y + 3}
                      width={5}
                      height={5}
                      fill="#D4AF37"
                    />
                  )}

                  {/* team lead badge */}
                  {isLead && n.h > 22 && n.w > 38 && (
                    <g style={{ pointerEvents: "none" }}>
                      <rect x={n.x + 4} y={n.y + 4} width={28} height={11} fill="#D4AF37" />
                      <text
                        x={n.x + 18}
                        y={n.y + 9.5}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={7}
                        fontWeight={700}
                        letterSpacing={0.4}
                        fill="#09090B"
                      >
                        LEAD
                      </text>
                    </g>
                  )}

                  {/* label: full member name, wrapped to fit the card */}
                  {(() => {
                    const maxW = n.w - 12;
                    if (maxW < 24 || n.h < 16) return null;
                    const startFs = Math.max(8, Math.min(13, Math.min(n.w, n.h) * 0.26));
                    let chosen: { fs: number; lines: string[] } | null = null;
                    for (let fs = startFs; fs >= 8; fs -= 0.5) {
                      const lines = wrapLabel(n.name, maxW, fs);
                      const lh = fs * 1.15;
                      if (
                        lines.every((l) => l.length * fs * 0.56 <= maxW) &&
                        lines.length * lh <= n.h - 6
                      ) {
                        chosen = { fs, lines };
                        break;
                      }
                    }
                    if (!chosen) return null;
                    const { fs, lines } = chosen;
                    const lh = fs * 1.15;
                    const firstY =
                      n.y + n.h / 2 - ((lines.length - 1) * lh) / 2 + (isLead ? 5 : 0);
                    return (
                      <text
                        x={n.x + n.w / 2}
                        y={firstY}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#F4F4F5"
                        fontSize={fs}
                        fontWeight={600}
                        stroke="#18181B"
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                        paintOrder="stroke"
                        style={{ pointerEvents: "none" }}
                      >
                        {lines.map((line, i) => (
                          <tspan key={i} x={n.x + n.w / 2} y={firstY + i * lh}>
                            {line}
                          </tspan>
                        ))}
                      </text>
                    );
                  })()}

                  {/* selection + hover outline */}
                  {(isSelected || isHover) && (
                    <rect
                      x={n.x - 1.5}
                      y={n.y - 1.5}
                      width={n.w + 3}
                      height={n.h + 3}
                      fill="none"
                      stroke={isSelected ? "#D4AF37" : "rgba(244,244,245,0.4)"}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                  )}
                </g>
              );
            })}

          {/* task blocks (appear when zoomed in) */}
          {scale >= 1.15 &&
            visibleNodes
              .filter((n) => n.kind === "task")
              .map((n) => {
                const isSelected = n.id === selectedId;
                const blocked = n.status === "blocked";
                return (
                  <rect
                    key={n.id}
                    x={n.x}
                    y={n.y}
                    width={Math.max(2, n.w)}
                    height={Math.max(2, n.h)}
                    fill={blocked ? "none" : statusColor[n.status ?? "todo"] ?? "#3F3F46"}
                    stroke={
                      blocked
                        ? "#D4AF37"
                        : isSelected
                        ? "#D4AF37"
                        : "rgba(244,244,245,0.18)"
                    }
                    strokeWidth={blocked || isSelected ? 1.5 : 0.5}
                    strokeDasharray={blocked ? "2 2" : undefined}
                    style={{ cursor: "pointer" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(n.id);
                    }}
                    onMouseEnter={() => setHoverId(n.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onMouseMove={(e) => handleMouseMove(e, n)}
                  />
                );
              })}

          {/* team labels */}
          {visibleNodes
            .filter((n) => n.kind === "team")
            .map((n) => (
              <g
                key={`label-${n.id}`}
                style={{ cursor: "pointer" }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(n.id);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  zoomTo(n);
                }}
                onMouseEnter={() => setHoverId(n.id)}
                onMouseLeave={() => setHoverId(null)}
                onMouseMove={(e) => handleMouseMove(e, n)}
              >
                <text
                  x={n.x + n.w / 2}
                  y={n.y + 22}
                  textAnchor="middle"
                  fill="#F4F4F5"
                  fontSize={16}
                  fontWeight={700}
                  style={{ pointerEvents: "none" }}
                >
                  {n.name}
                </text>
                <text
                  x={n.x + n.w / 2}
                  y={n.y + 40}
                  textAnchor="middle"
                  fill="#A1A1AA"
                  fontSize={11}
                  fontWeight={500}
                  style={{ pointerEvents: "none" }}
                >
                  {org.teams.find((t) => t.id === n.id)?.tagline ?? ""}
                </text>
              </g>
            ))}
        </g>
      </svg>

      {/* zoom controls */}
      <div className="absolute bottom-3 right-3 flex flex-col gap-1.5">
        <button
          onClick={() => zoomBy(1.35)}
          className="flex h-8 w-8 items-center justify-center border border-pewter2 bg-pewter text-zinc-300 transition-colors hover:border-gold hover:text-gold"
          title="Zoom in"
        >
          +
        </button>
        <button
          onClick={() => zoomBy(1 / 1.35)}
          className="flex h-8 w-8 items-center justify-center border border-pewter2 bg-pewter text-zinc-300 transition-colors hover:border-gold hover:text-gold"
          title="Zoom out"
        >
          −
        </button>
        <button
          onClick={fitAll}
          className="flex h-8 w-8 items-center justify-center border border-pewter2 bg-pewter text-zinc-300 transition-colors hover:border-gold hover:text-gold"
          title="Fit all"
        >
          ⤢
        </button>
      </div>

      {/* tooltip */}
      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 w-52 border border-pewter2 bg-pewter p-2.5 shadow-lift"
          style={{
            left: Math.min(tooltip.x + 14, size.w - 220),
            top: Math.min(tooltip.y + 14, size.h - 90),
          }}
        >
          <TooltipBody node={tooltip.node} org={org} />
        </div>
      )}
    </div>
  );
}

function TooltipBody({ node, org }: { node: MapNode; org: Org }) {
  if (node.kind === "team") {
    const team = org.teams.find((t) => t.id === node.id);
    if (!team) return null;
    return (
      <div>
        <div className="mb-1 flex items-center gap-1.5">
          <span className="h-2.5 w-2.5" style={{ background: node.color }} />
          <span className="text-[13px] font-semibold text-zinc-100">{team.name}</span>
        </div>
        <div className="text-[11px] text-zinc-400">
          {team.members.length} members, {team.members.reduce((a, m) => a + m.tasks.length, 0)} tasks
        </div>
      </div>
    );
  }
  if (node.kind === "person" || node.kind === "agent") {
    const team = org.teams.find((t) => t.id === node.teamId);
    const member = team?.members.find((m) => m.id === node.id);
    if (!member) return null;
    return (
      <div>
        <div className="flex items-center gap-1.5">
          <span className="text-[13px] font-semibold text-zinc-100">{member.name}</span>
          <span className="border border-pewter2 bg-pewter px-1 py-px text-[10px] text-zinc-400">
            {member.type}
          </span>
        </div>
        <div className="text-[11px] text-zinc-400">{member.role}</div>
        <div className="mt-1.5 text-[11px] text-zinc-400">
          {member.dailyDone}/{member.dailyGoal} done today
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="text-[12px] font-medium leading-tight text-zinc-100">{node.name}</div>
      <div className="mt-1 text-[11px] text-zinc-400">{node.status}</div>
    </div>
  );
}
