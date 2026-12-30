import "server-only";
import { cacheLife } from "next/cache";
import { LIST_LIFE, MEMORY_LIFE, seasonLife } from "@/lib/ftc-life";
import { place } from "@/lib/format";
import { pack, unpack, type Packed } from "@/lib/pack";
import { currentSeasons, frcSeasonFor } from "@/lib/seasons";
import { hasTbaKey, MissingTbaKeyError, tbaDistrictRankings, tbaDistricts, tbaEvents, tbaEventTeamKeys, tbaRegionalRankings, tbaSeasonTeams } from "@/lib/tba";
import { loadWorlds, pooled } from "@/lib/worlds/load";
import { buildRace, raceGaps, type RaceBoard, type RaceGaps } from "./build";
import { RACE_FIRST, RULES } from "./rules";

const today = () => new Date().toISOString().slice(0, 10);

/** Regionals and district events that aren't over, by the teams signed up for them. */
async function upcomingEvents(year: number): Promise<Record<number, string[]>> {
  "use cache: remote";
  // About 190 small requests before the season starts, so only once a day.
  cacheLife("days");
  const events = (await tbaEvents(year)).filter((e) => (e.event_type === 0 || e.event_type === 1) && e.end_date >= today());
  const lists = await pooled(events, 8, (e) => tbaEventTeamKeys(e.key));
  const out: Record<number, string[]> = {};
  lists.forEach((keys, i) => {
    for (const k of keys) (out[Number(k.slice(3))] ??= []).push(events[i].key);
  });
  return out;
}

async function cachedRace(year: number): Promise<Packed<RaceBoard[]>> {
  "use cache: remote";
  const past = year < frcSeasonFor(new Date());
  const [worlds, pool, districts, events, all, upcoming] = await Promise.all([
    loadWorlds("frc", year),
    tbaRegionalRankings(year),
    tbaDistricts(year),
    tbaEvents(year),
    tbaSeasonTeams(year),
    past ? {} : upcomingEvents(year).catch(() => null),
  ]);
  if (!worlds) throw new Error("No Worlds list for this season");
  const rows = await Promise.all(districts.map((d) => tbaDistrictRankings(d.key)));
  const teams = new Map(all.map((t) => [t.n, t]));
  cacheLife(past ? seasonLife(true) : LIST_LIFE);
  const boards = buildRace({
    rules: RULES[year] ?? null,
    pool,
    districts: districts.map((d, i) => ({ key: d.key, name: d.display_name, rows: rows[i] })),
    events: events.map((e) => ({
      key: e.key,
      name: e.name,
      start: e.start_date,
      end: e.end_date,
      where: place(e.city, e.state_prov, e.country),
      state: e.state_prov,
      country: e.country,
      type: e.event_type,
      district: e.district?.key ?? null,
    })),
    worlds,
    upcoming,
    lookup: (n) => teams.get(n),
    today: today(),
  });
  return pack(boards);
}

/** In memory too: it's about 500 KB, and each read of a saved copy costs by its size. */
async function memoryRace(year: number): Promise<RaceBoard[]> {
  "use cache";
  cacheLife(MEMORY_LIFE);
  return unpack(await cachedRace(year));
}

/** Just what a team page's badge needs, so it doesn't read the whole race. */
async function savedGaps(year: number): Promise<RaceGaps> {
  "use cache: remote";
  cacheLife(year < frcSeasonFor(new Date()) ? seasonLife(true) : LIST_LIFE);
  return raceGaps(await memoryRace(year));
}

async function memoryGaps(year: number): Promise<RaceGaps> {
  "use cache";
  cacheLife(MEMORY_LIFE);
  return savedGaps(year);
}

/** How far each team is from a Worlds spot, or null for seasons without a race. */
export async function loadRaceGaps(year: number): Promise<RaceGaps | null> {
  if (!(await raceSeasons()).includes(year)) return null;
  if (!hasTbaKey()) throw new MissingTbaKeyError();
  return memoryGaps(year);
}

/** Newest first. */
export async function raceSeasons(): Promise<number[]> {
  const { frc } = await currentSeasons();
  return Array.from({ length: Math.max(0, frc - RACE_FIRST + 1) }, (_, i) => frc - i);
}

/** The race in a season, or null for seasons without one. */
export async function loadRace(year: number): Promise<RaceBoard[] | null> {
  if (!(await raceSeasons()).includes(year)) return null;
  // Checked out here because errors lose their type inside "use cache".
  if (!hasTbaKey()) throw new MissingTbaKeyError();
  return memoryRace(year);
}
