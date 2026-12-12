import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { BarList } from "@/components/bar-list";
import { SchoolComparison } from "@/components/school-comparison";
import { Section } from "@/components/ui";
import { coreFounders, counts, employees, foundersOf, schools, startups } from "@/lib/data";
import { pct, score } from "@/lib/format";

export default function HomePage() {
  const topSchools = schools.slice(0, 10);
  const faces = coreFounders.filter((f) => f.profile.image).slice(0, 36);

  const panel = employees.matchedThreeLabs;
  const employeeTotal = panel.reduce((sum, row) => sum + row.employeeAffiliations, 0);
  const founderTotal = panel.reduce((sum, row) => sum + row.founderAffiliations, 0);
  const matched = panel.slice(0, 8).map((row) => ({
    school: row.school,
    founders: row.founderAffiliations / founderTotal,
    employees: row.employeeAffiliations / employeeTotal,
  }));
  const matchedMax = Math.max(...matched.flatMap((row) => [row.founders, row.employees]));

  return (
    <>
      <SchoolComparison
        known={counts.knownFounders}
        total={counts.startups}
        schools={schools.map((school) => ({
          name: school.name,
          slug: school.slug,
          founders: school.founders.length,
          startups: school.startups.length,
          rate: school.perAlumni?.rate ?? null,
          alumni: school.size?.alumni ?? null,
          living: school.size?.alumniBasis === "living",
        }))}
      />

      <Section
        title="Startup founders by school"
        note={`Founder data only. Counts distinct founders of Paraform-ranked startups with documented attendance, out of ${counts.knownFounders} with a known school. A founder who attended two schools counts once at each.`}
        action={
          <Link className="link" href="/schools">
            All {counts.schools} schools
          </Link>
        }
      >
        <BarList
          bars={topSchools.map((school) => ({
            label: school.name,
            href: `/schools/${school.slug}`,
            value: school.founders.length,
            display: String(school.founders.length),
          }))}
        />
      </Section>

      <Section
        title="Founders"
        action={
          <Link className="link" href="/founders">
            All {coreFounders.length} founders
          </Link>
        }
      >
        <ul className="grid grid-cols-6 gap-2 sm:grid-cols-9 lg:grid-cols-12">
          {faces.map((founder) => (
            <li key={founder.slug}>
              <Link href={`/founders/${founder.slug}`} title={founder.name} aria-label={founder.name} className="block transition-opacity hover:opacity-80">
                <Avatar name={founder.name} src={founder.profile.image} size={88} className="!h-auto !w-full aspect-square" />
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="AI labs: founder vs. employee school affiliations"
        note={`Anthropic, OpenAI and Thinking Machines Lab only, not the full startup list. Each school’s share uses a separate denominator: ${founderTotal.toLocaleString("en-US")} founder affiliations or ${employeeTotal.toLocaleString("en-US")} employee affiliations across 15 schools. The eight schools shown are those with the most employee affiliations.`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th scope="col" className="w-44 py-2 font-normal">School</th>
                <th scope="col" className="py-2 font-normal" colSpan={2}>Share of founder affiliations</th>
                <th scope="col" className="py-2 pl-6 font-normal" colSpan={2}>Share of employee affiliations</th>
              </tr>
            </thead>
            <tbody>
              {matched.map((row) => (
                <tr key={row.school} className="border-b border-line">
                  <th scope="row" className="py-2.5 text-left font-normal">{row.school}</th>
                  {[row.founders, row.employees].map((value, i) => (
                    <ShareCells key={i} value={value} max={matchedMax} second={i === 1} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title="Top-ranked startups"
        action={
          <Link className="link" href="/startups">
            All {counts.startups} startups
          </Link>
        }
      >
        <ol>
          {startups.slice(0, 8).map((startup) => {
            const team = foundersOf(startup.rank).filter((f) => f.isCore);
            return (
              <li key={startup.slug} className="relative flex items-center gap-4 border-b border-line py-3 first:border-t">
                <span className="num w-6 text-sm text-muted">{startup.rank}</span>
                <Link href={`/startups/${startup.slug}`} className="min-w-0 flex-1 truncate font-medium after:absolute after:inset-0">
                  {startup.name}
                </Link>
                <span className="hidden gap-1 sm:flex">
                  {team.slice(0, 6).map((f) => (
                    <Avatar key={f.slug} name={f.name} src={f.profile.image} size={28} />
                  ))}
                  {team.length > 6 ? <span className="num self-center pl-1 text-xs text-muted">+{team.length - 6}</span> : null}
                </span>
                <span className="num w-14 text-right text-sm">{score(startup.score)}</span>
              </li>
            );
          })}
        </ol>
      </Section>
    </>
  );
}

function ShareCells({ value, max, second }: { value: number; max: number; second: boolean }) {
  return (
    <>
      <td className={`w-[28%] py-2.5 ${second ? "pl-6" : ""}`}>
        <span className="block h-2 rounded-sm bg-wash">
          <span className={`block h-2 rounded-sm ${second ? "bg-faint" : "bg-ink"}`} style={{ width: `${(value / max) * 100}%` }} />
        </span>
      </td>
      <td className="num w-16 py-2.5 pl-3 text-right">{pct(value)}</td>
    </>
  );
}
