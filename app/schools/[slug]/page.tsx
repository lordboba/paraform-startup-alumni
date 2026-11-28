import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BarList } from "@/components/bar-list";
import { FounderCard } from "@/components/founder-card";
import { PageHeader, Section, SourceLink, Stat, Table } from "@/components/ui";
import { TRAYO_URL, employees, getSchool, schools, startups } from "@/lib/data";
import { toCard } from "@/lib/cards";
import { num, pct, score } from "@/lib/format";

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
