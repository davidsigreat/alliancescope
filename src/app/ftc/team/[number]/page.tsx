import { FollowTeamCalendar } from "@/components/AddToCalendar";
import { BigFlags, Place } from "@/components/Place";
import { splitPlace } from "@/lib/flags/place";
import { WorldsStar } from "@/components/worlds/WorldsStar";
import { WorldsBadge } from "@/components/worlds/WorldsBadge";
import { WinBanners } from "@/components/teams/WinBanners";
import { SeasonNav } from "@/components/teams/SeasonNav";
import { StarButton } from "@/components/teams/StarButton";
import { HistoryCard } from "@/components/teams/HistoryCard";
import { PercentileKey, Tinted } from "@/components/Percentile";
import { seasonQuery, sharing } from "@/lib/og";
import { tierOfRank } from "@/lib/percentile";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { TeamEventCard } from "@/components/event/TeamEventCard";
import { EventTypeBadge } from "@/components/EventTypeBadge";
import { attempt, Card, DataError, Empty, ProgramBadge, RecordStat, Skeleton, Stat } from "@/components/ui";
import { ftcStudentAward } from "@/lib/event/awards";
import { loadFtcEvent } from "@/lib/event/ftc";
import { ftcEventKind } from "@/lib/events/kind";
import { ftcEpa } from "@/lib/ftc-epa/season";
import { ftcTeam, ftcTeamLogo, type FtcTeamDetail } from "@/lib/ftc-first";
import { ftcTeamBasic } from "@/lib/ftcscout";
import { CONTACT_EMAIL } from "@/lib/site";
import { logoRequestHref, SMOOTH_LOGO_CLASS, submittedLogo } from "@/lib/submitted-logos";
import { teamDescription } from "@/lib/teams/describe";
import { ftcTeamBest, ftcTeamRecord, type FtcBest } from "@/lib/teams/ftc-record";
import { teamSummary } from "@/lib/teams/summary";
import { dateRange, fmt, place, precise, spaced } from "@/lib/format";
import { seasonIn, teamNumberIn } from "@/lib/address";
import { Facts } from "@/components/Facts";
import { teamFacts } from "@/lib/jsonld";
import { currentSeasons, FTC_FIRST_SEASON, ftcSeasonLabel } from "@/lib/seasons";

type Props = PageProps<"/ftc/team/[number]">;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { number: raw } = await params;
  const number = teamNumberIn(raw);
  const asked = (await searchParams).season;
  // The page loads all of this too, so it costs no extra requests.
  const { ftc: current } = await currentSeasons();
  const season = seasonIn(asked, FTC_FIRST_SEASON, current) ?? current;
  const team = number && (await attempt(ftcTeam(number, season))).data;
  if (!team) return { title: `FTC ${raw}` };
  const title = `FTC ${number} ${team.name}`;
  const summary = (await attempt(teamSummary("ftc", number, season))).data;
  return {
    title,
    description: teamDescription(place(team.location.city, team.location.state, team.location.country), summary),
    ...sharing(`/og/team/ftc/${number}${seasonQuery(asked)}`, title),
  };
}

async function TeamContent({ params, searchParams }: Props) {
  const { number: raw } = await params;
  const number = teamNumberIn(raw);
  if (!number) notFound();

  const sp = await searchParams;
  const { ftc: current } = await currentSeasons();
  const season = seasonIn(sp.season, FTC_FIRST_SEASON, current) ?? current;

  const res = await attempt(ftcTeam(number, season));
  if (res.error) return <DataError error={res.error} />;
  const team = res.data;
  if (!team) notFound();

  const { events } = team;
  const eventByCode = new Map(events.map((e) => [e.code, e]));
  const sent = submittedLogo("ftc", number);
  const logo = sent ?? (await attempt(ftcTeamLogo(number))).data;
  const sendLogo = logo ? null : logoRequestHref(CONTACT_EMAIL, number);

  const location = place(team.location.city, team.location.state, team.location.country);
  const where = splitPlace(location);

  return (
    <div className="space-y-5 max-sm:space-y-4">
      <Facts of={(site) => teamFacts(site, { program: "ftc", number, name: team.name, location: place(team.location.city, team.location.state, team.location.country), website: team.website })} />
      <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-4 gap-y-3 max-sm:items-center max-sm:gap-x-3 sm:gap-y-0">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- tiny avatar from FIRST's site, or one the team sent
          <img src={logo} alt={`FTC ${number} ${team.name} logo`} width={56} height={56} className={`h-14 w-14 self-start rounded-lg bg-white/10 sm:row-span-2 ${sent ? SMOOTH_LOGO_CLASS : "[image-rendering:pixelated]"}`} />
        ) : (
          <span title="No team logo" className="flex h-14 w-14 shrink-0 self-start sm:row-span-2 items-center justify-center rounded-lg bg-white/10 text-sm font-medium text-neutral-400">
            n/a
          </span>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm text-neutral-400">
            <ProgramBadge program="ftc" /> Team {team.number}
          </div>
          <h1 className="break-words text-xl font-bold leading-tight min-[24rem]:text-2xl sm:text-3xl">
            <WorldsStar program="ftc" season={season} team={number} />
            {team.name}
          </h1>
        </div>
        <div className="self-start sm:row-span-2">
          <StarButton program="ftc" number={number} />
        </div>
        <div className="min-w-0 max-sm:col-span-full sm:col-start-2">
          <div className="flex sm:my-2 flex-wrap items-center gap-x-3 gap-y-1.5">
            <div className="max-sm:hidden">
              <BigFlags flags={where.flags} />
            </div>
            <div className="min-w-0 flex-1 basis-40">
              <p className="text-neutral-400 max-sm:hidden">{[where.text, team.rookieYear && `Rookie ${team.rookieYear}`].filter(Boolean).join(" · ")}</p>
              <p className="text-sm text-neutral-400 sm:hidden">
                <Place>{location}</Place>
                {team.rookieYear && `${location && " · "}Rookie ${team.rookieYear}`}
              </p>
              {team.schoolName && <p className="break-words text-sm text-neutral-500">{team.schoolName}</p>}
            </div>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 text-sm max-sm:mt-3 max-sm:gap-1.5 sm:pointer-coarse:mt-0">
            {season === current && <FollowTeamCalendar page={`/ftc/team/${number}`} />}
            {team.website && (
              <a href={team.website} target="_blank" rel="noreferrer" className="tap link-chip text-sky-300 hover:underline">
                Website<span className="max-sm:hidden">&nbsp;↗</span>
              </a>
            )}
            <a href={`https://ftcscout.org/teams/${team.number}`} target="_blank" rel="noreferrer" className="tap link-chip text-neutral-400 hover:underline">
              FTCScout<span className="max-sm:hidden">&nbsp;↗</span>
            </a>
            {sendLogo && (
              <a href={sendLogo} className="tap link-chip text-neutral-400 hover:underline" title="Email us your team's logo to show it here">
                Send <span className="max-sm:hidden">your </span>logo
              </a>
            )}
          </div>
          <Suspense fallback={null}>
            <WorldsBadge program="ftc" season={season} team={number} />
          </Suspense>
        </div>
      </header>

      <Suspense fallback={<TeamSeasons number={number} season={season} seasons={[season]} />}>
        <Seasons number={number} season={season} current={current} />
      </Suspense>

      <Card title={
          <>
            <span className="sm:hidden">{ftcSeasonLabel(season)} season</span>
            <span className="max-sm:hidden">
              Season {ftcSeasonLabel(season)} — {season === current ? "Record, EPA and best OPR" : "Record and best OPR"} (non-penalty)
            </span>
          </>
        } action={<Link href="/about#which" className="shrink-0 text-xs text-sky-300 hover:underline">EPA or OPR?</Link>}>
        <Suspense fallback={<Skeleton lines={3} />}>
          <SeasonStats team={team} season={season} current={season === current} />
        </Suspense>
      </Card>

      <Suspense fallback={null}>
        <WinBanners team={number} events={events.map((e) => loadFtcEvent(season, e.code))} />
      </Suspense>

      <Suspense fallback={null}>
        <History team={team} season={season} />
      </Suspense>

      {events.length ? (
        <div className="space-y-4">
          {events.map((event) => (
            <Suspense
              key={event.code}
              fallback={
                <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <p className="mb-3 font-bold text-neutral-300">{event.name}</p>
                  <Skeleton lines={4} />
                </section>
              }
            >
              <FtcTeamEvent season={season} code={event.code} team={number} name={event.name} start={event.start} end={event.end} type={event.type} />
            </Suspense>
          ))}
        </div>
      ) : (
        <Card title="Events">
          <Empty>No events this season yet.</Empty>
        </Card>
      )}

      {team.awards.length > 0 && (
        <Card title="Awards">
          <ul className="space-y-1 text-sm">
            {team.awards.map((a, i) => (
              <li key={i}>
                {ftcStudentAward(a.type, eventByCode.get(a.eventCode)?.start ?? "") ?? spaced(a.type)}
                {a.placement > 1 ? ` #${a.placement}` : ""}{" "}
                <span className="text-neutral-500">— {eventByCode.get(a.eventCode)?.name ?? a.eventCode}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function TeamSeasons({ number, season, seasons }: { number: number; season: number; seasons: number[] }) {
  return <SeasonNav program="ftc" seasons={seasons.map((s) => ({ label: ftcSeasonLabel(s), href: `/ftc/team/${number}?season=${s}`, on: s === season }))} />;
}

/** The seasons a team played in. */
async function Seasons({ number, season, current }: { number: number; season: number; current: number }) {
  const played = (await attempt(ftcTeamBasic(number))).data?.seasons ?? [];
  const seasons = [...new Set([current, season, ...played])].filter((s) => s >= FTC_FIRST_SEASON && s <= current).sort((a, b) => b - a);
  return <TeamSeasons number={number} season={season} seasons={seasons} />;
}

async function SeasonStats({ team, season, current }: { team: FtcTeamDetail; season: number; current: boolean }) {
  const [record, best] = await Promise.all([attempt(ftcTeamRecord(team)), attempt(ftcTeamBest(team, season))]);
  const r = record.data;
  const b = best.data;
  if (!b && !r?.record && !r?.scrimmages) return <Empty>No match data for this season yet.</Empty>;
  const stat = (label: string, { value, rank }: FtcBest, sub: string) => (
    <Stat className={sub ? "max-sm:col-span-3" : "max-sm:col-span-2"} label={label} value={rank === null ? fmt(value) : <Tinted tier={tierOfRank(rank, b!.count)} v={value}>{fmt(value)}</Tinted>} sub={rank === null ? undefined : `#${rank}${sub}`} />
  );
  return (
    <div className="grid grid-cols-6 gap-2 sm:grid-cols-5">
      {/* Scrimmages don't count, but a team that has only played those would look like its record is missing. */}
      {r && !r.record && r.scrimmages ? <RecordStat record={r.scrimmages} note="Scrimmages only, unofficial" /> : <RecordStat record={r?.record ?? null} />}
      {b && stat("Total npOPR", b.total, ` of ${b.count} worldwide`)}
      {b && stat("Auto", b.auto, "")}
      {b && stat("TeleOp", b.teleop, "")}
      <Stat className={b ? "max-sm:col-span-2" : "max-sm:col-span-3"} label="Events" value={team.events.length} />
      {current && (
        <Suspense fallback={null}>
          <SeasonEpa team={team.number} />
        </Suspense>
      )}
      {b?.total.rank ? (
        <div className="col-span-full pt-1">
          <PercentileKey note="among all teams this season" />
        </div>
      ) : null}
    </div>
  );
}

async function History({ team, season }: { team: FtcTeamDetail; season: number }) {
  if (!(await attempt(ftcTeamBest(team, season))).data) return null;
  return <HistoryCard program="ftc" team={team.number} season={season} seasonLabel={ftcSeasonLabel(season)} />;
}

/** Only the current season has EPA. */
async function SeasonEpa({ team }: { team: number }) {
  const epa = await ftcEpa();
  const row = epa?.teams[team];
  if (!epa || !row) return null;
  const [total, auto, teleop, rank] = row;
  return (
    <>
      <Stat className="max-sm:col-span-2" label="EPA" value={<Tinted tier={tierOfRank(rank, epa.count)} v={total}>{fmt(total)}</Tinted>} sub={<>#{rank}<span className="max-sm:hidden"> of {epa.count} worldwide</span></>} />
      <Stat className="max-sm:col-span-2" label="Auto EPA" value={<span title={precise(auto)}>{fmt(auto)}</span>} />
      <Stat className="max-sm:col-span-2" label="TeleOp EPA" value={<span title={precise(teleop)}>{fmt(teleop)}</span>} />
    </>
  );
}

async function FtcTeamEvent({
  season,
  code,
  team,
  name,
  start,
  end,
  type,
}: {
  season: number;
  code: string;
  team: number;
  name: string;
  start: string;
  end: string;
  type: string;
}) {
  const res = await attempt(loadFtcEvent(season, code));
  if (!res.data) {
    return (
      <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm">
        <Link href={`/ftc/event/${season}/${code}`} className="font-bold text-sky-300 hover:underline">
          {name}
        </Link>{" "}
        <p className="text-neutral-400">
          {dateRange(start, end)} · <EventTypeBadge kind={ftcEventKind(type, name)} full />
        </p>
        {res.error && <p className="mt-1 text-neutral-500">Couldn&apos;t load this event&apos;s matches.</p>}
      </section>
    );
  }
  return <TeamEventCard ev={res.data} team={team} />;
}

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Skeleton lines={10} />}>
      <TeamContent {...props} />
    </Suspense>
  );
}
