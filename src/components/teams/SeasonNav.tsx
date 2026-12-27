"use client";

import Link from "@/components/Link";

const ON = { frc: "bg-sky-500/20 text-sky-200", ftc: "bg-orange-500/20 text-orange-200" };

/** Brings the chosen season into view in the row's own sideways scroll, without moving the page. */
function reveal(el: HTMLElement | null) {
  const row = el?.parentElement;
  if (el && row && row.scrollWidth > row.clientWidth) row.scrollLeft = el.offsetLeft - row.offsetLeft - (row.clientWidth - el.offsetWidth) / 2;
}

/**
 * A team's seasons, newest first. On phones they're one row to swipe, sized so that the last one in
 * view is cut in half, which shows there's more.
 */
export function SeasonNav({ program, seasons }: { program: "frc" | "ftc"; seasons: { label: string; href: string; on: boolean }[] }) {
  return (
    <nav aria-label="Seasons" className="flex gap-1.5 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:[scrollbar-width:none] sm:flex-wrap">
      {seasons.map(({ label, href, on }) => (
        <Link
          key={href}
          ref={on ? reveal : undefined}
          href={href}
          aria-current={on ? "page" : undefined}
          className={`tap shrink-0 justify-center whitespace-nowrap rounded-md px-2.5 py-1 text-center text-sm ${program === "frc" ? "max-sm:min-w-[calc(100%/5.7)]" : "max-sm:min-w-[calc(100%/3.7)]"} ${on ? ON[program] : "bg-white/5 text-neutral-300 hover:bg-white/10"}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
