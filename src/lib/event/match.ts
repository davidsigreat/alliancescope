import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { eventLife } from "@/lib/ftc-life";
import { matchOfId, type FtcLevel } from "@/lib/ftc-convert";
import { ftcMatchScore } from "@/lib/ftc-first";
import { sbMatchPrediction, type MatchPrediction } from "@/lib/statbotics";
import type { TeamId } from "@/lib/team-id";
import { frcMatchMore, matchExtra, type FrcMatchExtras } from "@/lib/frc-first";
import { humanize } from "@/lib/humanize";
import type { NEvent, NLink } from "./types";

/** One match, program-neutral. */
export type MatchDetail = {
  title: string;
  time: string | null; // ISO
  red: { teams: TeamId[]; score: number | null };
  blue: { teams: TeamId[]; score: number | null };
  winner: "red" | "blue" | "tie" | null;
  /** Score breakdown rows, in the source's order. */
  breakdown: { label: string; red: Cell; blue: Cell }[];
  videos: { label: string; youtubeId: string | null; url: string }[];
  prediction: MatchPrediction | null;
  external: NLink[];
  /** FRC: its score splits and videos as the public API gives them. */
  extra?: FrcMatchExtras[string];
};
export type Cell = number | string | boolean | null;

/* ---------- helpers ---------- */

const cell = (v: unknown): Cell =>
  typeof v === "number" || typeof v === "string" || typeof v === "boolean" ? v : v === null || v === undefined ? null : JSON.stringify(v);

/** Flatten {a: 1, hub: {x: 2}} into rows "A", "Hub: X". */
function flatten(red: Record<string, unknown>, blue: Record<string, unknown>, prefix = ""): MatchDetail["breakdown"] {
  const rows: MatchDetail["breakdown"] = [];
  const keys = [...new Set([...Object.keys(red ?? {}), ...Object.keys(blue ?? {})])];
  for (const k of keys) {
    const r = red?.[k];
    const b = blue?.[k];
    const label = prefix ? `${prefix}: ${humanize(k)}` : humanize(k);
    if ((r && typeof r === "object" && !Array.isArray(r)) || (b && typeof b === "object" && !Array.isArray(b))) {
      rows.push(...flatten((r ?? {}) as Record<string, unknown>, (b ?? {}) as Record<string, unknown>, label));
    } else {
      rows.push({ label, red: cell(r), blue: cell(b) });
    }
  }
  return rows;
}

const winnerOf = (red: number | null, blue: number | null): MatchDetail["winner"] =>
  red === null || blue === null ? null : red > blue ? "red" : blue > red ? "blue" : "tie";

/* ---------- FRC (FIRST and TBA, with a Statbotics prediction) ---------- */

export function frcTitle(m: { comp_level: string; set_number: number; match_number: number }, year: number): string {
  if (m.comp_level === "qm") return `Qualification ${m.match_number}`;
  if (m.comp_level === "f") return `Final ${m.match_number}`;
  if (m.comp_level === "sf" && year >= 2023) return `Playoff match ${m.set_number}${m.match_number > 1 ? ` (replay ${m.match_number - 1})` : ""}`;
  const name = { ef: "Eighthfinal", qf: "Quarterfinal", sf: "Semifinal" }[m.comp_level] ?? m.comp_level.toUpperCase();
  return `${name} ${m.set_number}, game ${m.match_number}`;
}

/** "sf5m1" -> set 5, match 1. Quals have no sets: "qm12" is match 12. */
function slotIn(slug: string) {
  const [, comp_level = "", a, b] = /^(qm|ef|qf|sf|f)(\d+)(?:m(\d+))?$/.exec(slug) ?? [];
  return comp_level === "qm" ? { comp_level, set_number: 1, match_number: Number(a) } : { comp_level, set_number: Number(a), match_number: Number(b ?? 1) };
}

/** Teams and scores come with the event. Only this match's breakdown, videos and prediction are looked up. */
export async function loadFrcMatch(ev: NEvent, slug: string): Promise<MatchDetail | null> {
  const m = ev.matches.find((x) => x.slug === slug);
  if (!m) return null;
  const slot = slotIn(slug);
  const replayed = slot.comp_level === "sf" && Number(ev.seasonLabel) >= 2023 && ev.matches.some((x) => x.slug === `sf${slot.set_number}m2`);
  const [more, prediction] = await Promise.all([frcMatchMore(m, replayed), sbMatchPrediction(m.key)]);
  return {
    title: frcTitle(slot, Number(ev.seasonLabel)),
    time: m.time,
    red: { teams: m.red, score: m.redScore },
    blue: { teams: m.blue, score: m.blueScore },
    winner: more?.winning_alliance || winnerOf(m.redScore, m.blueScore),
    breakdown: more?.score_breakdown ? flatten(more.score_breakdown.red, more.score_breakdown.blue) : [],
    videos: (more?.videos ?? []).map((v, i) =>
      v.type === "youtube"
        ? { label: `Video ${i + 1}`, youtubeId: v.key.split("?")[0], url: `https://www.youtube.com/watch?v=${v.key}` }
        : { label: `${v.type} video`, youtubeId: null, url: v.type === "tba" ? `https://www.thebluealliance.com/match/${m.key}` : "#" },
    ),
    prediction,
    external: [
      { label: "TBA", url: `https://www.thebluealliance.com/match/${m.key}` },
      { label: "Statbotics", url: `https://statbotics.popcornpenguins.com/match/${m.key}` },
    ],
    extra: more ? matchExtra(m.key, more, m.redScore!, m.blueScore!) : undefined,
  };
}

/* ---------- FTC (FIRST) ---------- */

/** Fields that say nothing about the score. */
const NOT_A_SCORE = new Set(["alliance", "team"]);
type Sides = { red: Record<string, unknown>; blue: Record<string, unknown> };

/** One match's score breakdown. `score` is only here so that a new one is looked up right away. */
async function cachedFtcScore(season: number, code: string, id: number, dates: { start: string; end: string }, score: string): Promise<Sides | null> {
  "use cache: remote";
  void score;
  cacheTag(`ftc-event:${season}:${code}`);
  const sides = await ftcMatchScore(season, code, id);
  const life = eventLife(dates, true, Date.now());
  cacheLife(sides ? { ...life, revalidate: Math.max(life.revalidate, 60 * 60) } : life);
  return sides;
}

export function ftcTitle(m: { level: FtcLevel; series: number; matchNum: number }): string {
  switch (m.level) {
    case "Quals":
      return `Qualification ${m.matchNum}`;
    case "DoubleElim":
      return `Playoff match ${m.series}${m.matchNum > 1 ? ` (replay ${m.matchNum - 1})` : ""}`;
    case "Finals":
      return `Final ${m.matchNum}`;
    case "Semis":
      return `Semifinal ${m.series}, game ${m.matchNum}`;
  }
}

export async function loadFtcMatch(ev: NEvent, season: number, code: string, id: number): Promise<MatchDetail | null> {
  const m = ev.matches.find((x) => x.slug === String(id));
  if (!m) return null;
  const at = matchOfId(id);
  const scores = m.redScore === null ? null : await cachedFtcScore(season, code, id, { start: ev.start, end: ev.end }, `${m.redScore}-${m.blueScore}`);
  const trim = (s: Record<string, unknown>) => Object.fromEntries(Object.entries(s).filter(([k]) => !NOT_A_SCORE.has(k)));
  return {
    title: `${ftcTitle(at)} · ${m.label}`,
    time: m.time,
    red: { teams: m.red, score: m.redScore },
    blue: { teams: m.blue, score: m.blueScore },
    winner: winnerOf(m.redScore, m.blueScore),
    breakdown: scores ? flatten(trim(scores.red), trim(scores.blue)) : [],
    videos: [],
    prediction: null,
    external: [
      { label: "FIRST", url: `https://ftc-events.firstinspires.org/${season}/${code}` },
      { label: "FTCScout", url: `https://ftcscout.org/events/${season}/${code}/matches?scores=${id}` },
    ],
  };
}
