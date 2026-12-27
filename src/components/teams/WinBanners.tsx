import localFont from "next/font/local";
import Image from "next/image";
import Link from "@/components/Link";
import firstLogo from "./banner/first.png";
import frcLogo from "./banner/frc.png";
import ftcLogo from "./banner/ftc.png";
import { bannerTitles } from "@/lib/event/awards";
import type { NEvent } from "@/lib/event/types";

/**
 * Archivo's heavy cut is close to the lettering on the real banners. Google's file has every weight
 * and width (90 KB), so these hold only the one used here. The second has the letters of Turkish,
 * Polish and the like, and is only downloaded for a name that needs it.
 */
const archivo = localFont({ src: "./banner/archivo-latin.woff2", weight: "800", preload: false, adjustFontFallback: false });
const archivoExt = localFont({ src: "./banner/archivo-ext.woff2", weight: "800", preload: false, declarations: [{ prop: "unicode-range", value: "U+100-17F, U+218-21B" }] });
const FONT = `${archivo.style.fontFamily}, ${archivoExt.style.fontFamily}, sans-serif`;

/**
 * A banner for each event the team won this season, laid out like the ones FIRST hands out.
 * Nothing if there are none.
 */
export async function WinBanners({ team, events }: { team: number; events: Promise<NEvent | null>[] }) {
  // An event that doesn't load only loses its own banner.
  const loaded = await Promise.all(events.map((e) => e.catch(() => null)));
  const banners = loaded.flatMap((ev) => (ev ? bannerTitles(ev, team).map((title) => ({ ev, title })) : []));
  if (!banners.length) return null;
  // One or two would leave most of a phone's row empty, so there they lie on their side, one above the other.
  const wide = banners.length < 3;
  return (
    // A banner is 160 units wide (320 on its side). Every size inside one, from w-103 to the lettering,
    // counts in those units through --spacing, so it all scales with the banner.
    // Three to a row on phones, however wide they are, with a shorter last row in the middle. On bigger screens, as many as fit.
    <ul aria-label="Banners" style={{ fontFamily: FONT }} className="flex flex-wrap justify-center gap-2.5 uppercase sm:justify-start">
      {banners.map(({ ev, title }) => (
        <li key={`${ev.basePath}:${title}`} className={`@container flex sm:w-[6.67rem] ${wide ? "w-full" : "w-[calc((100%-1.25rem)/3)]"}`}>
          <Link
            href={ev.basePath}
            title={`${title}, ${ev.name}, ${ev.seasonLabel}`}
            className={`flex w-full items-center [--spacing:calc(100cqi/160)] sm:min-h-268 sm:flex-col ${wide ? "max-sm:gap-16 max-sm:px-20! max-sm:py-12! max-sm:[--spacing:calc(100cqi/320)]" : "min-h-268 flex-col"} px-6 text-center font-extrabold leading-none text-white hover:brightness-110 focus-visible:brightness-110 ${ev.program === "frc" ? "bg-[#005ca5] pb-20 pt-32" : "bg-[#ff6e12] pb-26 pt-23"}`}
          >
            {ev.program === "frc" ? (
              <>
                <Image src={frcLogo} alt="FIRST Robotics Competition" unoptimized className="w-103" />
                <span className={lettering(wide)}>
                  <span className={`mt-23 flex h-15 items-center ${wide ? "max-sm:mt-0 max-sm:empty:hidden" : ""}`}>
                    {title === "Impact Award" && <Image src={firstLogo} alt="FIRST" unoptimized className="w-51" />}
                  </span>
                  <span className="mt-8 whitespace-nowrap text-[length:--spacing(16)]">{title}</span>
                  <span className="mt-8 text-[length:--spacing(11.5)] tracking-wider">{ev.seasonLabel}</span>
                  <EventName name={ev.name} className="mt-8" />
                </span>
              </>
            ) : (
              <>
                <Image src={ftcLogo} alt="FIRST Tech Challenge" unoptimized className="w-84" />
                <span className={lettering(wide)}>
                  <EventName name={ev.name} className={`my-auto py-12 text-[#084d90] ${wide ? "max-sm:my-0 max-sm:pt-0 max-sm:pb-8" : ""}`} />
                  <span className="text-[length:--spacing(18.5)]">{title}</span>
                  <span className={`mt-25 text-[length:--spacing(14)] ${wide ? "max-sm:mt-8" : ""}`}>{ev.seasonLabel.replace(/^(\d\d)(\d\d)–(\d\d)$/, "$1$2 - $1$3")}</span>
                </span>
              </>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Around a banner's words. It only shapes them on a banner that lies on its side, where they sit beside the logo. */
const lettering = (wide: boolean) => `contents ${wide ? "max-sm:flex max-sm:min-w-0 max-sm:flex-1 max-sm:flex-col max-sm:items-center" : ""}`;

/** Lettered as large as its longest word allows, and smaller when the name is long. */
function EventName({ name, className }: { name: string; className: string }) {
  const longest = Math.max(...name.split(/[\s-]+/).map((w) => w.length));
  const size = Math.min(name.length > 45 ? 11 : 14, 178 / longest);
  return (
    <span className={`max-w-full text-balance leading-[1.1] [overflow-wrap:anywhere] ${className}`} style={{ fontSize: `calc(var(--spacing) * ${size})` }}>
      {name}
    </span>
  );
}
