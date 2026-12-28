import Link from "@/components/Link";
import { attempt } from "@/components/ui";
import type { Program } from "@/lib/worlds/build";
import { worldsHref } from "@/lib/worlds/href";
import { loadWorldsSpots } from "@/lib/worlds/load";

/** On a team's page: that it earned a Worlds spot this season, and where. Nothing if it didn't, or the list can't load. */
export async function WorldsBadge({ program, season, team }: { program: Program; season: number; team: number }) {
  const list = (await attempt(loadWorldsSpots(program, season))).data;
  const spot = list?.teams[team];
  if (!spot) return null;
  const went = list.checked && spot[1] === 1;
  const { key, title } = list.groups[spot[0]];
  return (
    <Link
      href={worldsHref(program, season, "", key)}
      className="tap mt-2 inline-flex max-w-full max-sm:w-full max-sm:justify-center rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-sm text-amber-200 hover:bg-amber-400/20"
    >
      {went ? (
        "Went to Worlds"
      ) : (
        <>
          <span className="max-sm:hidden">Earned a&nbsp;</span>Worlds spot
        </>
      )}
      {key !== "other" && key !== "pre" && <>&nbsp;· {title}</>}
    </Link>
  );
}
