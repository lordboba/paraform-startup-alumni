import type { Metadata } from "next";
import { SortableTable } from "@/components/sortable-table";
import { PageHeader } from "@/components/ui";
import { counts, schools } from "@/lib/data";
import { num, pct, score } from "@/lib/format";

export const metadata: Metadata = { title: "Schools" };

export default function SchoolsPage() {
  return (
    <>
      <PageHeader title="Schools">
        {counts.schools} schools attended by {counts.knownFounders} founders. Employee columns cover a 15-school panel at
        Anthropic, OpenAI and Thinking Machines Lab, so most schools have no employee figure.
      </PageHeader>
      <SortableTable
        searchLabel="Search schools"
        linkKey="name"
        initialSort="founders"
        columns={[
          { key: "name", label: "School" },
          { key: "founders", label: "Founders", numeric: true },
          { key: "share", label: "Share", numeric: true },
          { key: "startups", label: "Startups", numeric: true },
          { key: "meanScore", label: "Mean score", numeric: true, hideOnMobile: true },
          { key: "employees", label: "Employees, 3 labs", numeric: true, hideOnMobile: true },
          { key: "employeeShare", label: "Employee share", numeric: true, hideOnMobile: true },
        ]}
        rows={schools.map((school) => ({
          id: school.slug,
          href: `/schools/${school.slug}`,
          values: {
            name: school.name,
            founders: school.founders.length,
            share: school.founderShare,
            startups: school.startups.length,
            meanScore: school.meanScore,
            employees: school.employeeProfiles,
            employeeShare: school.employeeShare,
          },
          text: {
            share: pct(school.founderShare),
            ...(school.meanScore != null && { meanScore: score(school.meanScore) }),
            ...(school.employeeProfiles != null && { employees: num(school.employeeProfiles) }),
            ...(school.employeeShare != null && { employeeShare: pct(school.employeeShare) }),
          },
        }))}
      />
    </>
  );
}
