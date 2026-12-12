import { degreeSchools, fieldCounts, reportingSchools, previousYears, years } from "@/lib/fields";
import type { Metadata } from "next";
import { PageHeader, Section, SourceLink } from "@/components/ui";
import { PARAFORM_URL, RATE_BASE, TRAYO_URL, UPDATED, WORKBOOK, counts, founders, rates, schools } from "@/lib/data";
import { num, rate } from "@/lib/format";
import { populationSource } from "@/lib/geo";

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
  const livingCounts = schools.filter((s) => s.perAlumni && s.size?.alumniBasis === "living").length;
  const wikipediaCounts = schools.filter((s) => s.size?.enrollmentSource?.includes("wikipedia.org")).length;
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

      {rates.students.schools ? (
        <Section title="Founders per capita">
          <div className="grid max-w-2xl gap-4">
            <p>
              Raw counts favour large schools, so each school’s founders are also divided by two published size figures:
              founders per {num(RATE_BASE.students)} enrolled students and founders per {num(RATE_BASE.alumni)} alumni.
              A rate of 10 per {num(RATE_BASE.alumni)} alumni is 0.01% of alumni.
            </p>
            <p>
              Enrollment is the latest total headcount found, undergraduate and graduate, for {rates.students.schools} of{" "}
              {counts.schools} schools. It comes from the school’s own facts page or data set where one was found, and
              otherwise from the school’s English Wikipedia infobox ({wikipediaCounts} schools). Alumni is the school’s
              own count, found for {rates.alumni.schools} schools: {livingCounts} say living alumni, and the other{" "}
              {rates.alumni.schools - livingCounts} give a total without saying so, which can include the deceased and
              makes those rates look lower. Each figure links to its source on the school’s page.
            </p>
            <p>
              The figures were collected in November 2026. Enrollment figures were compared with Wikipedia wherever it
              lists one. Alumni counts were read from search results for the cited pages. Those for 13 of the schools
              with three or more founders were then checked against the pages themselves, and five were corrected, by
              up to 12%. The rest have not been checked that way.
            </p>
            <p>
              Each school page also compares its rate with all schools pooled: every founder affiliation at a school with
              a figure, divided by those schools’ combined population. That pooled rate is {rate(rates.students.pooled)}{" "}
              per {num(RATE_BASE.students)} students and {rate(rates.alumni.pooled)} per {num(RATE_BASE.alumni)} alumni.
            </p>
            <p>
              These are rough rates. Enrollment describes today’s student body, while founders attended over several
              decades. Schools define and date their alumni counts differently. Only schools with at least one founder
              appear, so the pooled rate overstates the rate across all universities. And with one or two founders, a
              small school ranks high by arithmetic alone, so read each rate next to the founder count. For that reason
              the schools table leaves out one-founder schools while it is sorted by a per-capita column, and
              schools with one founder or one startup while it is sorted by mean score; a link above the table shows
              them again.
            </p>
          </div>
        </Section>
      ) : null}

      <div id="fields">
        <Section title="Founders relative to field size">
          <div className="grid max-w-2xl gap-4">
            <p>
              Divide all founders who attended a school by the selected alumni count and multiply by 100,000.
              Changing the field changes only the denominator. A smaller program can raise this number even if
              none of the founders studied that subject. This comparison cannot tell you how likely graduates of
              a major are to start companies.
            </p>
            <p>
              We collected {fieldCounts.length} field counts across {reportingSchools} schools. Each profile links
              to the source and names the group counted. Some departments track active or living alumni, while
              others report all graduates. CS and computing includes computing colleges and combined departments.
              Science covers faculties with different subject mixes. Environmental programs have their own category.
              Counts can overlap across schools within a university. Reporting dates vary and some sources are undated.
            </p>
            <p>
              A + means the school reported at least that many alumni. We use the stated minimum, so the resulting
              rate is an upper bound. An ≈ marks an approximation. Ratios based on these numbers are illustrative,
              and close rankings can reverse. MIT’s engineering and science estimates use its July 2024 living alumni count
              multiplied by the reported shares of 47% and 20% respectively, rounded to the nearest hundred.
            </p>
            <p>
              The separate degree options use the{" "}
              <SourceLink href="https://nces.ed.gov/ipeds/datacenter/DataFiles.aspx">NCES IPEDS Completions files</SourceLink>
              {" "}for {degreeSchools} US schools. We add first-major bachelor’s or master’s awards for the ten
              reporting years ending in {years}, using revised files where available. Profiles also show
              the preceding decade ({previousYears}) for context. The first Olin class graduated in 2006. Degrees measure program size
              during that period. They do not count unique alumni or match the founders’ attendance years.
            </p>
            <p>
              We use <SourceLink href="https://nces.ed.gov/ipeds/cipcode/">CIP codes</SourceLink> for computer science
              (11.0701), computing and information sciences (11, including CS), engineering (14), computer engineering (14.09), electrical engineering (14.10), mechanical engineering (14.19), business (52),
              math and statistics (27), economics (45.06), biological sciences (26) physical sciences (40) and physics (40.08).
              Schools may classify similar programs differently. Missing and zero counts never generate a rate.
            </p>
          </div>
        </Section>
      </div>

      <Section title="Map">
        <div className="grid max-w-2xl gap-4">
          <p>
            Each school sits at the coordinates on its English Wikipedia article, or at the town it is in where the
            article gives none. Its country and US state come from that point. A founder counts once in each place they
            studied, however many schools they attended there, so a place’s total can be lower than the sum of its
            schools.
          </p>
          <p>
            “Built there” counts the founders of startups headquartered in a place, using the headquarters city in the
            Paraform ranking. Net flow is built there minus studied there. “Stayed” is the share of founders who
            studied in a place and also founded a startup headquartered in it. Distance is measured in a straight line
            from school to headquarters, averaged per founder, and the median founder is shown.
          </p>
          <p>
            “To Bay Area” is the share of founders who studied in a place and have a startup headquartered in San
            Francisco, Palo Alto, Mountain View, Menlo Park or Redwood City. “Studied elsewhere” is the share who
            also have a counted school outside that place: in another country on the world map, and in another state
            or abroad on the US map. Only the schools recorded for each founder count, so earlier schooling the
            sources leave out is missed and the share is a floor.
          </p>
          <p>
            Schools can also be sized by employees: the profiles at Anthropic, OpenAI and Thinking Machines Lab in
            the <SourceLink href={TRAYO_URL}>Trayo Research</SourceLink> panel. That panel covers 15 schools, 14 of
            which are on the map; its fifteenth entry pools every IIT campus and has no single location.
          </p>
          <p>
            Three measures are filed under Advanced because they are noisier or say less than they seem to. The share
            from a place’s largest school is 100% by construction where the place has one school. Co-founder reach
            counts the other places, or for a school the other schools, whose alumni co-founded a startup with its
            founders; it grows with the size of founding teams, so a single founder of a startup with a dozen
            founders can put a school near the top. Score-weighted founders counts each founder as the mean Paraform
            score of the startups they founded; scores span only 0.66 to 0.82, so it ranks places almost exactly as
            the plain founder count does.
          </p>
          <p>
            Founders per million residents uses population figures from{" "}
            <SourceLink href={populationSource}>Wikidata</SourceLink>, whose reference years range from 2013 to 2026.
            All 50 startups are headquartered in the United States, Toronto or Paris, so every other country shows a
            net outflow by construction. A place with one founder is left unranked on the per-resident and
            distance measures. The three shares (stayed, to Bay Area, studied elsewhere) are left unranked for a place
            with fewer than five founders, because a share of two or three people moves in steps too large to compare.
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
