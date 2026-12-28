/**
 * The browser client for the org-fractal backend.
 *
 * Every endpoint returns its payload directly — there is no envelope
 * wrapper. Error responses are `{ error: { code, message } }`.
 */
import type { Org } from "../types";
import { TEAM_PALETTE } from "./layout";

/** Header totals, from GET /api/stats (the stats module's OrgStats). */
export interface OrgStats {
  totalTeams: number;
  people: number;
  agents: number;
  totalMembers: number;
  totalTasks: number;
  running: number;
  blocked: number;
  doneToday: number;
  doneTodayRatio: number;
}

/** One activity-feed row, from GET /api/activity. */
export interface ActivityItem {
  ts: string;
  kind: string;
  message: string;
  member_id?: string;
  team_id?: string;
  task_id?: string;
}

/** The activity stream, from GET /api/activity. */
export interface ActivityFeed {
  items: ActivityItem[];
}

const env = (import.meta as unknown as { env?: { VITE_API_BASE?: string; VITE_API_TOKEN?: string } }).env;
const API_BASE = env?.VITE_API_BASE ?? "http://localhost:8080";
/** Optional read token, baked at build time (VITE_API_TOKEN). Used when the
 *  backend runs with REQUIRE_AUTH=true. Bake a READ-ONLY role token (monitor):
 *  anything stronger would ship write power to every visitor's browser. */
const API_TOKEN = env?.VITE_API_TOKEN || undefined;
const TIMEOUT_MS = 3000;

/** The Org shape the backend must return; a guard against a bad payload. */
function isOrg(value: unknown): value is Org {
  if (typeof value !== "object" || value === null) return false;
  const org = value as { name?: unknown; teams?: unknown };
  return typeof org.name === "string" && Array.isArray(org.teams);
}

async function getJson<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers: Record<string, string> = {};
    if (API_TOKEN) headers.Authorization = `Bearer ${API_TOKEN}`;
    const res = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
      headers,
    });
    if (!res.ok) {
      throw new Error(`GET ${path} failed: ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** The full Org, unwrapped. Throws on any failure or timeout. */
export async function getOrg(): Promise<Org> {
  const org = await getJson<unknown>("/api/org");
  if (!isOrg(org)) {
    throw new Error("GET /api/org returned an unexpected payload");
  }
  // Poster theme: every team gets a primary color, cycled by index. The seed's
  // own colors are ignored so the map and the panels always agree.
  org.teams.forEach((t, i) => {
    t.color = TEAM_PALETTE[i % TEAM_PALETTE.length];
  });
  return org;
}

/** The flat header totals, unwrapped. */
export function getStats(): Promise<OrgStats> {
  return getJson<OrgStats>("/api/stats");
}

/** The activity feed, newest first. Default limit 20, cap 200. */
export function getActivity(limit = 20): Promise<ActivityFeed> {
  return getJson<ActivityFeed>(`/api/activity?limit=${limit}`);
}
