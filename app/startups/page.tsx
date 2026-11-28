import type { Metadata } from "next";
import { SortableTable } from "@/components/sortable-table";
import { PageHeader, SourceLink } from "@/components/ui";
import { PARAFORM_URL, foundersOf, startups } from "@/lib/data";
import { num, score } from "@/lib/format";

export const metadata: Metadata = { title: "Startups" };

export default function StartupsPage() {
  return (
    <>
      <PageHeader title="Startups">
        The 50 entries in <SourceLink href={PARAFORM_URL}>Paraform’s Talent Density Index</SourceLink>. Rank, score,
        headcount and headquarters are transcribed from the ranking.
      </PageHeader>
      <SortableTable
        searchLabel="Search startups"
        linkKey="name"
        initialSort="rank"
        initialDirection="asc"
        columns={[
          { key: "rank", label: "Rank", numeric: false },
          { key: "name", label: "Startup" },
          { key: "hq", label: "HQ", hideOnMobile: true },
          { key: "score", label: "Score", numeric: true },
          { key: "headcount", label: "Headcount", numeric: true, hideOnMobile: true },
          { key: "founders", label: "Founders", numeric: true },
          { key: "schools", label: "Schools", numeric: true, hideOnMobile: true },
        ]}
        rows={startups.map((startup) => {
          const team = foundersOf(startup.rank).filter((f) => f.isCore);
          return {
            id: startup.slug,
            href: `/startups/${startup.slug}`,
            values: {
              rank: startup.rank,
              name: startup.name,
              hq: startup.hq,
              score: startup.score,
              headcount: startup.headcount,
              founders: team.length,
              schools: new Set(team.flatMap((f) => f.schools)).size,
            },
            text: { score: score(startup.score), headcount: num(startup.headcount) },
          };
        })}
      />
    </>
  );
}
