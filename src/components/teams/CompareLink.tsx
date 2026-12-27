import Link from "@/components/Link";

/** Links to the team's recap card and to the Compare page with this team already on it. */
export function CompareLink({ program, team, season }: { program: "frc" | "ftc"; team: number; season: number }) {
  return (
    <span className="flex flex-wrap justify-end gap-x-4 max-sm:shrink-0 max-sm:flex-nowrap max-sm:gap-x-3 whitespace-nowrap text-xs text-sky-300">
      <Link href={`/${program}/team/${team}/recap?${program === "frc" ? "year" : "season"}=${season}`} className="tap hover:underline">
        <span className="max-sm:hidden">Season recap card →</span>
        <span className="sm:hidden">Recap</span>
      </Link>
      <Link href={`/${program}/compare?teams=${team}&season=${season}`} className="tap hover:underline">
        <span className="max-sm:hidden">Open in Compare →</span>
        <span className="sm:hidden">Compare</span>
      </Link>
    </span>
  );
}
