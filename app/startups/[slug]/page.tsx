import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarList } from "@/components/bar-list";
import { FounderCard } from "@/components/founder-card";
import { PageHeader, SchoolLink, Section, SourceLink, Stat, Table } from "@/components/ui";
import { TRAYO_URL, employees, foundersOf, getStartup, schoolSlug, hasSchoolPage, startups } from "@/lib/data";
import { toCard } from "@/lib/cards";
import { num, pct, score } from "@/lib/format";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => startups.map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return { title: getStartup((await params).slug)?.name };
}

/** Ranked entries with a per-employer column in the Trayo panel. */
const TRAYO_LAB: Record<number, { key: "anthropic" | "openai" | "thinkingMachines" | "xai"; label: string }> = {
  2: { key: "anthropic", label: "Anthropic" },
  3: { key: "openai", label: "OpenAI" },
  4: { key: "thinkingMachines", label: "Thinking Machines Lab" },
  24: { key: "xai", label: "xAI" },
};

/** Series names the highest-degree source uses, where they differ from the ranking. */
const DEGREE_SERIES: Record<number, string> = { 4: "Thinking Machines" };

export default async function StartupPage({ params }: Params) {
  const startup = getStartup((await params).slug);
  if (!startup) notFound();

  const team = foundersOf(startup.rank);
  const core = team.filter((f) => f.roles.some((r) => r.rank === startup.rank && r.roster === "core"));
  const alternative = team.filter((f) => !core.includes(f));

  const lab = TRAYO_LAB[startup.rank];
  const trayo = lab
    ? [...employees.trayo].sort((a, b) => b[lab.key] - a[lab.key]).filter((row) => row[lab.key] > 0)
    : [];
  const degrees = employees.highestDegree.filter(
    (row) => row.series === (DEGREE_SERIES[startup.rank] ?? startup.name) && row.school !== "Every other school",
  );
  const thresholds = employees.thresholds.filter((row) => row.employer === startup.name && row.denominator == null);
  const otherCounts = employees.otherCounts.filter((row) => row.employer === startup.name);
  const bounds = employees.networkBounds.filter((row) => row.rank === startup.rank);
  const examples = employees.examples.filter((row) => row.rank === startup.rank);
  const schoolHref = (name: string) => (hasSchoolPage(name) ? `/schools/${schoolSlug(name)}` : undefined);

  return (
    <>
      <PageHeader
        kicker={
          <Link className="link" href="/startups">
            Startups
          </Link>
        }
        title={startup.name}
      />
      <dl className="grid max-w-2xl grid-cols-2 gap-x-8 gap-y-6 pb-12 sm:grid-cols-4">
        <Stat value={startup.rank} label="Paraform rank" />
        <Stat value={score(startup.score)} label="Talent density score" />
        <Stat value={`~${num(startup.headcount)}`} label="Employees" />
        <div>
          <dd className="text-xl leading-9 tracking-tight sm:text-2xl sm:leading-9">{startup.hq}</dd>
          <dt className="mt-1 text-sm text-muted">Headquarters</dt>
        </div>
      </dl>

      <Section title="Founders">
        <ul className="grid grid-cols-1 gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {core.map((founder) => (
            <FounderCard key={founder.slug} founder={toCard(founder)} />
          ))}
        </ul>
        {alternative.length ? (
          <>
            <h3 className="mb-1 mt-8 text-sm text-muted">Disputed or alternative founding roles</h3>
            <ul className="grid grid-cols-1 gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
              {alternative.map((founder) => (
                <FounderCard key={founder.slug} founder={toCard(founder)} />
              ))}
            </ul>
          </>
        ) : null}
      </Section>

      {lab ? (
        <Section
          title="Employee schools"
          note={
            <>
              {lab.label} employee profiles by school, August 2026, 15-school panel.{" "}
              <SourceLink href={TRAYO_URL}>Trayo Research</SourceLink>
            </>
          }
        >
          <BarList
            bars={trayo.map((row) => ({
              label: row.school,
              href: schoolHref(row.school),
              value: row[lab.key],
              display: num(row[lab.key]),
            }))}
          />
        </Section>
      ) : null}

      {degrees.length ? (
        <Section
          title="Engineers and researchers by highest degree"
          note={
            <>
              Share of {num(degrees[0].total)} engineering and research staff.{" "}
              <SourceLink href={degrees[0].source}>Tako / People Data Labs</SourceLink>
            </>
          }
        >
          <BarList
            bars={degrees.map((row) => ({
              label: row.school,
              href: schoolHref(row.school),
              value: row.people,
              display: pct(row.share),
            }))}
          />
        </Section>
      ) : null}

      {otherCounts.length ? (
        <Section
          title="A second employee snapshot"
          note={
            <>
              Of {num(otherCounts[0].denominator)} current-employer profiles that list an education.{" "}
              <SourceLink href={otherCounts[0].source}>AI Intelligence Graph</SourceLink>
            </>
          }
        >
          <BarList
            bars={otherCounts.map((row) => ({
              label: row.school,
              href: schoolHref(row.school),
              value: row.count,
              display: num(row.count),
            }))}
          />
        </Section>
      ) : null}

      {thresholds.map((row) => (
        <Section key={row.source} title="Leading employee schools" note={row.note}>
          <p>
            {row.schools} · <SourceLink href={row.source} />
          </p>
        </Section>
      ))}

      {bounds.length ? (
        <Section
          title="Engineering profile ranges"
          note="Current engineers per school, bounded from pooled current and former profiles in Zelcast’s self-selected engineering network."
        >
          <Table
            head={["School", "Employer label", "Current low", "Current high"]}
            rows={bounds.map((row) => [
              <SourceLink key="s" href={row.source}>{row.school}</SourceLink>,
              row.employer,
              <span key="l" className="num">{row.currentLow}</span>,
              <span key="h" className="num">{row.currentHigh}</span>,
            ])}
          />
        </Section>
      ) : null}

      {examples.length ? (
        <Section title="Employee examples" note="Selected public profiles of people who are not founders.">
          <Table
            head={["Employee", "Role", "School"]}
            rows={examples.map((row) => [
              <SourceLink key="n" href={row.roleSource}>{row.name}</SourceLink>,
              row.role,
              <span key="s">
                <SchoolLink name={row.school} /> (<SourceLink href={row.educationSource}>source</SourceLink>)
              </span>,
            ])}
          />
        </Section>
      ) : null}

      {!lab && !degrees.length && !otherCounts.length && !thresholds.length && !bounds.length && !examples.length ? (
        <Section title="Employees">
          <p className="text-muted">No public school data was found for this startup’s employees.</p>
        </Section>
      ) : null}
    </>
  );
}
