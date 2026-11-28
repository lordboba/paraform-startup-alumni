import type { Metadata } from "next";
import { PageHeader, Section, SourceLink } from "@/components/ui";
import { PARAFORM_URL, TRAYO_URL, UPDATED, WORKBOOK, counts, founders } from "@/lib/data";

export const metadata: Metadata = { title: "Methodology" };

const SOURCES = [
  ["Paraform", PARAFORM_URL, "The population: 50 ranked entries with rank, score, estimated headcount and headquarters. Rank 24 groups Anysphere (Cursor) and xAI."],
  ["Trayo Research", TRAYO_URL, "August 2026 all-role employee counts for 15 schools at Anthropic, OpenAI, Thinking Machines Lab and xAI. CC BY 4.0."],
  ["Tako / People Data Labs", "https://tako.com/ai-lab-talent/", "Engineers and researchers by highest degree at OpenAI, Anthropic, Mistral and Thinking Machines."],
  ["Metix AI", "https://metix.ai/reports/mapping/ai-customer-service-talent-map-2026", "Leading schools at Decagon and Sierra, each with at least five employees. Exact counts are withheld."],
  ["AI Intelligence Graph", "https://venkatapagadala.com/notebook/ai/graph/anthropic", "A second Anthropic snapshot: 3,001 profiles with an education entry."],
  ["Zelcast", "https://zelcast.com/alumni", "Self-selected engineering network used for per-school ranges at 37 entries. Never pooled into all-staff estimates."],
] as const;

export default function MethodologyPage() {
  const disputed = founders.length - counts.coreFounders;
  return (
    <>
      <PageHeader title="Methodology">Reviewed {UPDATED}. All figures are dated snapshots of public records.</PageHeader>

      <Section title="Founders">
        <div className="grid max-w-2xl gap-4">
          <p>
            The core roster has {counts.coreFounders} distinct founders and launch members, identified from launch
            announcements, official histories, university records, interviews and public profiles. School histories are
            documented for {counts.knownFounders} of them.
          </p>
          <p>
            Undergraduate, graduate, unfinished, exchange and documented visiting study all count. A founder counts once
            per school, so someone who attended two schools appears under both. Faculty appointments, postdocs and
            research visits do not count.
          </p>
          <p>
            {disputed} people have a founding role that sources dispute. They are listed on startup pages and in the
            directory, and are left out of every count and chart.
          </p>
        </div>
      </Section>

      <Section title="Employees">
        <div className="grid max-w-2xl gap-4">
          <p>
            Employee figures come from separate providers with different populations and dates, and are never summed
            across providers. Only seven ranked entries have a direct school aggregate. Current-employer profiles can lag
            departures.
          </p>
          <p>
            The named employee examples are a convenience sample that includes targeted UCLA searches. Nothing here
            estimates a workforce-wide school distribution across all 50 startups, or a graduate’s odds of working at one.
          </p>
        </div>
      </Section>

      <Section title="Photos and profile links">
        <div className="grid max-w-2xl gap-4">
          <p>
            Founder photos come from Wikimedia Commons where a freely licensed portrait exists, and otherwise from the
            founder’s own public X or GitHub avatar. Each Commons photo is credited on the founder’s page. Founders with
            no public photo show initials.
          </p>
          <p>
            LinkedIn, X, GitHub and personal-site links come from Wikidata and from public search results that tie the
            profile to the founder’s company. A missing link means none was confirmed.
          </p>
        </div>
      </Section>

      <Section title="Sources">
        <ul className="grid max-w-2xl gap-5">
          {SOURCES.map(([name, url, note]) => (
            <li key={name}>
              <SourceLink href={url}>{name}</SourceLink>
              <p className="mt-1 text-sm text-muted">{note}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Data">
        <p className="max-w-2xl">
          Every record, with its source link, is in the{" "}
          <a className="link" href={WORKBOOK} download>
            analysis workbook (.xlsx)
          </a>
          .
        </p>
      </Section>
    </>
  );
}
