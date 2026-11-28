import type { Metadata } from "next";
import { FounderDirectory } from "@/components/founder-directory";
import { PageHeader } from "@/components/ui";
import { counts, founders, schools, startups } from "@/lib/data";
import { toCard } from "@/lib/cards";

export const metadata: Metadata = { title: "Founders" };

export default async function FoundersPage({
  searchParams,
}: {
  searchParams: Promise<{ school?: string; startup?: string }>;
}) {
  const { school, startup } = await searchParams;
  const schoolNames = schools.map((s) => s.name).sort((a, b) => a.localeCompare(b));
  const startupNames = startups.map((s) => s.name);
  return (
    <>
      <PageHeader title="Founders">
        {counts.coreFounders} founders and launch members across {counts.startups} ranked startups, plus{" "}
        {founders.length - counts.coreFounders} people whose founder status is disputed. Select anyone for their schools,
        sources and profiles.
      </PageHeader>
      <FounderDirectory
        founders={founders.map(toCard)}
        schools={schoolNames}
        startups={startupNames}
        initialSchool={schoolNames.includes(school ?? "") ? school : ""}
        initialStartup={startupNames.includes(startup ?? "") ? startup : ""}
      />
    </>
  );
}
