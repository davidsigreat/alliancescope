import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { attempt } from "@/components/ui";
import { eventsWhere } from "@/lib/events/list";
import { eventsBetween, windowAround } from "@/lib/events/nearby";
import { REGIONS, regionBySlug } from "@/lib/regions/list";
import { regionTeams } from "@/lib/regions/load";
import { currentSeasons, frcSeasonFor, ftcSeasonFor } from "@/lib/seasons";
import { SITE_URL } from "@/lib/site";

const PAGES = ["", "/events", "/teams", "/regions", "/worlds", "/worlds/race", "/records", "/about", "/developers", "/frc/match-prediction", "/ftc/match-prediction", "/frc/compare", "/ftc/compare", "/privacy"];

/**
 * Teams that are listed too: the strongest `top` in each program, from a region or from everywhere (null). Crawlers open
 * every page listed here and each costs hosting usage, so add teams a few at a time.
 */
const TEAMS_FROM = [
  { region: null, top: 100 },
  { region: "hawaii", top: 200 },
];

/** Events are listed from this many days before they start until this many after they end. */
const EVENT_DAYS = 14;

/**
 * Events that are over, from this season on: every FRC event, but only FTC's championships because
 * it has about 1,800 events a season. Going further back costs hosting usage too, so do it a season at a time.
 */
const PAST_FROM = { frc: 2025, ftc: 2024 };
const FTC_CHAMPIONSHIPS = new Set(["CH", "WC"]);

async function pastEvents(program: "frc" | "ftc"): Promise<string[]> {
  const { today, ...current } = await currentSeasons();
  const seasons = Array.from({ length: Math.max(0, current[program] - PAST_FROM[program] + 1) }, (_, i) => PAST_FROM[program] + i);
  const lists = await Promise.all(seasons.map((s) => eventsWhere(program, s, () => true)));
  return lists
    .flat()
    .filter((e) => e.end.slice(0, 10) < today && !e.kind.noMatches && (program === "frc" || FTC_CHAMPIONSHIPS.has(e.kind.code)))
    .map((e) => e.href);
}

async function nearbyEvents(program: "frc" | "ftc"): Promise<string[]> {
  const [from, to] = windowAround((await currentSeasons()).today, EVENT_DAYS);
  // The window can reach into the season before or after.
  const seasons = new Set([from, to].map((d) => (program === "frc" ? frcSeasonFor : ftcSeasonFor)(new Date(d))));
  const lists = await Promise.all([...seasons].map((s) => eventsWhere(program, s, () => true)));
  return eventsBetween(lists.flat(), from, to).map((e) => e.href);
}

/** Pages for search engines to find. Most team links on the site name a season, and robots.ts keeps crawlers off those. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("days");

  const teams = async (program: "frc" | "ftc", region: string | null, top: number) =>
    ((await regionTeams(region ? regionBySlug(region) : null, program, top))?.rows ?? []).map((t) => `/${program}/team/${t.n}`);
  const lists = await Promise.all(
    (["frc", "ftc"] as const).flatMap((program) => [attempt(nearbyEvents(program)), attempt(pastEvents(program)), ...TEAMS_FROM.map(({ region, top }) => attempt(teams(program, region, top)))]),
  );
  // Leave out what didn't load, and try again soon.
  if (lists.some((l) => l.error)) cacheLife("minutes");

  // An event can be both recent and over, and a Hawaii team can also be in the top 100.
  const paths = new Set([...PAGES, ...REGIONS.map((r) => `/region/${r.slug}`), ...lists.flatMap((l) => l.data ?? [])]);
  return [...paths].map((path) => ({ url: `${SITE_URL ?? "http://localhost:3000"}${path}` }));
}
