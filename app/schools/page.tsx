import type { Metadata } from "next";
import { SortableTable } from "@/components/sortable-table";
import { PageHeader } from "@/components/ui";
import { counts, schools } from "@/lib/data";
import { num, pct, rate, score } from "@/lib/format";

export const metadata: Metadata = { title: "Schools" };

export default function SchoolsPage() {
  return (
    <>
      <PageHeader title="Schools">
        {counts.schools} schools attended by {counts.knownFounders} founders. The two per-capita columns divide each
        school’s founders by its enrolled students and by its alumni; with one or two founders, a small school can top
        either list. Employee columns cover a 15-school panel at Anthropic, OpenAI and Thinking Machines Lab, so most
        schools have no employee figure.
      </PageHeader>
      <SortableTable
        searchLabel="Search schools"
        linkKey="name"
        initialSort="founders"
        columns={[
          { key: "name", label: "School" },
          { key: "founders", label: "Founders", numeric: true },
          { key: "share", label: "Share", numeric: true },
          { key: "perStudents", label: "Per 10k students", numeric: true, hideOnMobile: true },
          { key: "perAlumni", label: "Per 100k alumni", numeric: true, hideOnMobile: true },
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
            perStudents: school.perStudents?.rate ?? null,
            perAlumni: school.perAlumni?.rate ?? null,
            startups: school.startups.length,
            meanScore: school.meanScore,
            employees: school.employeeProfiles,
            employeeShare: school.employeeShare,
          },
          text: {
            share: pct(school.founderShare),
            ...(school.perStudents && { perStudents: rate(school.perStudents.rate) }),
            ...(school.perAlumni && { perAlumni: rate(school.perAlumni.rate) }),
            ...(school.meanScore != null && { meanScore: score(school.meanScore) }),
            ...(school.employeeProfiles != null && { employees: num(school.employeeProfiles) }),
            ...(school.employeeShare != null && { employeeShare: pct(school.employeeShare) }),
          },
        }))}
      />
    </>
  );
}
