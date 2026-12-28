import Link from "@/components/Link";
import { attempt } from "@/components/ui";
import { raceHref } from "@/lib/race/href";
import { loadRaceGaps } from "@/lib/race/load";

/** On an FRC team's page during the season: how far it is from a Worlds spot. Nothing once it has one. */
export async function RaceBadge({ season, team }: { season: number; team: number }) {
  const found = (await attempt(loadRaceGaps(season))).data?.[team];
  if (!found) return null;
  const [group, rank, gap] = found;
  const where = gap === 0 ? "at" : `${Math.abs(gap)} ${Math.abs(gap) === 1 ? "point" : "points"} ${gap > 0 ? "above" : "below"}`;
  return (
    <Link href={raceHref(season, group, team)} className="tap mt-2 inline-flex max-w-full max-sm:w-full max-sm:justify-center rounded-md border border-sky-400/30 bg-sky-400/10 px-2 py-0.5 text-sm text-sky-200 hover:bg-sky-400/20">
      Race to Worlds: #{rank}, {where} the line
    </Link>
  );
}
