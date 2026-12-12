import { choices, displayCount, fieldRate, population, previousYears, years } from "@/lib/fields";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarList } from "@/components/bar-list";
import { FounderCard } from "@/components/founder-card";
import { PageHeader, Section, SourceLink, Stat, Table } from "@/components/ui";
import { RATE_BASE, TRAYO_URL, employees, getSchool, schools, startups } from "@/lib/data";
import { toCard } from "@/lib/cards";
import { num, pct, rate, score, times } from "@/lib/format";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => schools.map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return { title: getSchool((await params).slug)?.name };
}

const LABS = [
  ["anthropic", "Anthropic"],
  ["openai", "OpenAI"],
  ["thinkingMachines", "Thinking Machines Lab"],
  ["xai", "xAI"],
] as const;

export default async function SchoolPage({ params }: Params) {
  const school = getSchool((await params).slug);
  if (!school) notFound();

  const byStartup = school.startups
    .map((startup) => ({
      startup,
      people: school.founders.filter((f) =>
        f.education.some((e) => e.school === school.name && e.rank === startup.rank && e.status === "included"),
      ),
    }))
    .sort((a, b) => b.people.length - a.people.length || a.startup.rank - b.startup.rank);

  const trayo = employees.trayo.find((row) => row.school === school.name);
  const examples = employees.examples.filter((e) => e.school === school.name);
  const startupName = new Map(startups.map((s) => [s.rank, s]));

  const byField = choices.flatMap(choice => {
    const p = population(school.name, choice);
    return p ? [{ choice, p, rate: fieldRate(school.founders.length, p) }] : [];
  });
  const programs = byField.filter(r => !r.choice.level);
  const degrees = byField.filter(r => r.choice.level === "bachelors");
  const size = school.size;
  const dated = (label: string, year: string | null) => (year ? `${label}, ${year}` : label);
  const sizeRows = size
    ? [
        {
          label: dated("Enrolled students", size.enrollmentYear),
          people: size.enrollment,
          source: size.enrollmentSource,
          per: school.perStudents,
          base: RATE_BASE.students,
        },
        {
          label: dated(size.alumniBasis === "living" ? "Living alumni" : "Alumni", size.alumniYear),
          people: size.alumni,
          source: size.alumniSource,
          per: school.perAlumni,
          base: RATE_BASE.alumni,
        },
      ].filter((row) => row.people != null)
    : [];

  return (
    <>
      <PageHeader
        kicker={
          <Link className="link" href="/schools">
            Schools
          </Link>
        }
        title={school.name}
      />
      <dl className="grid max-w-2xl grid-cols-2 gap-x-8 gap-y-6 pb-12 sm:grid-cols-4">
        <Stat value={school.founders.length} label={school.founders.length === 1 ? "Founder" : "Founders"} />
        <Stat value={pct(school.founderShare)} label="Of known founders" />
        <Stat value={school.startups.length} label="Ranked startups" />
        <Stat value={school.meanScore == null ? "–" : score(school.meanScore)} label="Mean startup score" />
      </dl>

      <Section
        title="Founders"
        action={
          <Link className="link" href={`/founders?school=${encodeURIComponent(school.name)}`}>
            Open in directory
          </Link>
        }
      >
        <ul className="grid grid-cols-1 gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {school.founders.map((founder) => (
            <FounderCard key={founder.slug} founder={toCard(founder)} />
          ))}
        </ul>
      </Section>

      <Section title="Where alumni founded companies" note="One count per founder per startup.">
        <BarList
          bars={byStartup.map(({ startup, people }) => ({
            label: startup.name,
            href: `/startups/${startup.slug}`,
            value: people.length,
            display: String(people.length),
          }))}
        />
      </Section>

      {sizeRows.length ? (
        <Section
          title="Founders per capita"
          note={
            <>
              Founders divided by the school’s published size. The last column compares each rate with every school
              that has the figure, pooled: 1× is average.
              {size?.note ? ` ${size.note}` : ""}
            </>
          }
        >
          <Table
            head={["Measure", "People", "Founders per capita", "Against all schools"]}
            rows={sizeRows.map((row) => [
              row.label,
              <SourceLink key="p" href={row.source ?? ""}>
                <span className="num">{num(row.people!)}</span>
              </SourceLink>,
              <span key="r">
                <span className="num">{rate(row.per!.rate)}</span> per {num(row.base)}
              </span>,
              <span key="i" className="num">{times(row.per!.index)}</span>,
            ])}
          />
        </Section>
      ) : null}

      {byField.length > 0 && (
        <div id="fields">
          <Section title="Alumni by field" note={<>
            Each rate uses all {school.founders.length} {school.founders.length === 1 ? "founder" : "founders"} at {school.name}, regardless of major.
            A plus sign marks a lower bound. Rates from rounded totals are approximate.{" "}
            <Link href="/methodology#fields" className="link">How counts work</Link>
          </>}>
            {programs.length ? (
              <ul className="divide-y divide-line">
                {programs.map(({ choice, p, rate: r }) => (
                  <li key={choice.id} className="py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <a className="link font-medium" href={p.url}>{p.scope}</a>
                      <span>{displayCount(p)} alumni · {p.basis !== "exact" && "≈"}{rate(r!)} founders per 100k</span>
                    </div>
                    <p className="mt-1 text-sm text-muted">{p.evidence}</p>
                  </li>
                ))}
              </ul>
            ) : <p>No verified alumni headcount by field is available for this school.</p>}
            {degrees.length > 0 && <>
              <h3 className="mt-8 text-lg font-medium">Degrees by major · {years}</h3>
              <p className="mb-4 text-sm text-muted">
                <a className="link" href={degrees[0].p.url}>IPEDS</a> counts degrees awarded by first major.
                One person can earn more than one. CS falls under computing, engineering includes its subfields and
                physics falls under physical sciences. A zero means no awards under that code.
              </p>
              <Table head={["Field", "Bachelor’s", "Master’s"]} rows={degrees.map(({choice,p}) => [
                choice.name, num(p.count), num(byField.find(r => r.choice.id === "masters:" + choice.key)!.p.count),
              ])} />
              <details className="mt-5">
                <summary className="cursor-pointer font-medium">Compare with {previousYears}</summary>
                <p className="my-3 text-sm text-muted">
                  Bachelor’s degrees by first major. Changes can reflect new programs or a shift in how the school classifies them.
                </p>
                <Table head={["Field", previousYears, years, "Change"]} rows={degrees.map(({choice,p}) => [
                  choice.name, num(p.prior!), num(p.count),
                  p.prior ? ((p.count - p.prior) / p.prior).toLocaleString("en-US", {
                    style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1,
                  }) : "—",
                ])} />
              </details>
            </>}
          </Section>
        </div>
      )}

      {trayo ? (
        <Section
          title="Where alumni work"
          note={
            <>
              Employee profiles listing this school in August 2026, across the four labs in the{" "}
              <SourceLink href={TRAYO_URL}>Trayo Research</SourceLink> panel.
            </>
          }
        >
          <BarList
            bars={LABS.map(([key, label]) => ({ label, value: trayo[key], display: num(trayo[key]) }))}
          />
        </Section>
      ) : null}

      {examples.length ? (
        <Section title="Employee examples" note="Selected public profiles. These do not estimate workforce share.">
          <Table
            head={["Employee", "Startup", "Role"]}
            rows={examples.map((e) => [
              <SourceLink key="n" href={e.educationSource}>{e.name}</SourceLink>,
              <Link key="s" className="link" href={`/startups/${startupName.get(e.rank)!.slug}`}>
                {startupName.get(e.rank)!.name}
              </Link>,
              <SourceLink key="r" href={e.roleSource}>{e.role}</SourceLink>,
            ])}
          />
        </Section>
      ) : null}
    </>
  );
}
