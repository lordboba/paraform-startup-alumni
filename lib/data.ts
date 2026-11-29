import foundersJson from "@/data/founders.json";
import startupsJson from "@/data/startups.json";
import employeesJson from "@/data/employees.json";
import profilesJson from "@/data/profiles.json";
import schoolSizesJson from "@/data/school-sizes.json";
import type { Founder, FounderRate, FounderRecord, Profile, School, SchoolSize, Startup } from "./types";

export const UPDATED = "November 28, 2026";
export const WORKBOOK = "/startup-alumni-analysis.xlsx";
export const PARAFORM_URL = "https://www.paraform.com/talent-density-index";
export const TRAYO_URL = "https://www.trayo.ai/research/ai-lab-colleges/";

export const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const startups = startupsJson as Startup[];
export const employees = employeesJson;

const startupByRank = new Map(startups.map((s) => [s.rank, s]));
const profiles = profilesJson as Record<string, Profile>;

export const founders: Founder[] = (foundersJson as FounderRecord[]).map((record) => {
  const coreRanks = new Set(record.roles.filter((r) => r.roster === "core").map((r) => r.rank));
  const schools = [
    ...new Set(
      record.education
        .filter((e) => e.status === "included" && coreRanks.has(e.rank))
        .map((e) => e.school),
    ),
  ];
  return {
    ...record,
    profile: profiles[record.slug] ?? {},
    isCore: coreRanks.size > 0,
    schools,
    startups: [...new Set(record.roles.map((r) => r.rank))].map((rank) => startupByRank.get(rank)!),
  };
});

export const coreFounders = founders.filter((f) => f.isCore);
export const knownFounders = coreFounders.filter((f) => f.schools.length > 0);

const panel = new Map(employees.matchedThreeLabs.map((row) => [row.school, row.employeeAffiliations]));
const panelTotal = employees.matchedThreeLabs.reduce((sum, row) => sum + row.employeeAffiliations, 0);

const sizes = new Map((schoolSizesJson as SchoolSize[]).map((row) => [row.school, row]));

/** Per-capita rates are quoted per this many students and per this many alumni. */
export const RATE_BASE = { students: 10_000, alumni: 100_000 } as const;

/**
 * Founders per capita for each school, plus an index against the pooled rate:
 * all founder affiliations at schools with a figure, divided by those schools' combined population.
 */
function founderRates(
  rows: { name: string; founders: number }[],
  population: (name: string) => number | null | undefined,
  base: number,
) {
  const known = rows.flatMap((row) => {
    const people = population(row.name);
    return people ? [{ ...row, people }] : [];
  });
  const pooled = known.reduce((sum, r) => sum + r.founders, 0) / known.reduce((sum, r) => sum + r.people, 0);
  return {
    pooled: pooled * base,
    schools: known.length,
    byName: new Map<string, FounderRate>(
      known.map((r) => [r.name, { rate: (r.founders / r.people) * base, index: r.founders / r.people / pooled }]),
    ),
  };
}

const foundersBySchool = new Map<string, Founder[]>();
for (const founder of coreFounders) {
  for (const school of founder.schools) {
    if (!foundersBySchool.has(school)) foundersBySchool.set(school, []);
    foundersBySchool.get(school)!.push(founder);
  }
}

const tally = [...foundersBySchool].map(([name, list]) => ({ name, founders: list.length }));
/** Pooled per-capita rates, and how many schools have each denominator. */
export const rates = {
  students: founderRates(tally, (name) => sizes.get(name)?.enrollment, RATE_BASE.students),
  alumni: founderRates(tally, (name) => sizes.get(name)?.alumni, RATE_BASE.alumni),
};

function buildSchools(): School[] {
  return [...foundersBySchool].map(([name, list]) => {
    const ranks = new Set<number>();
    for (const founder of list) {
      for (const e of founder.education) {
        if (e.school === name && e.status === "included") ranks.add(e.rank);
      }
    }
    const entries = [...ranks].sort((a, b) => a - b).map((rank) => startupByRank.get(rank)!);
    const employeeProfiles = panel.get(name) ?? null;
    return {
      slug: slugify(name),
      name,
      founders: list,
      founderShare: list.length / knownFounders.length,
      startups: entries,
      meanScore: entries.length ? entries.reduce((sum, s) => sum + s.score, 0) / entries.length : null,
      employeeProfiles,
      employeeShare: employeeProfiles == null ? null : employeeProfiles / panelTotal,
      size: sizes.get(name) ?? null,
      perStudents: rates.students.byName.get(name) ?? null,
      perAlumni: rates.alumni.byName.get(name) ?? null,
    };
  });
}

export const schools = buildSchools().sort(
  (a, b) => b.founders.length - a.founders.length || a.name.localeCompare(b.name),
);

export const schoolSlug = (name: string) => slugify(name);
const schoolBySlug = new Map(schools.map((s) => [s.slug, s]));
export const getSchool = (slug: string) => schoolBySlug.get(slug);
export const hasSchoolPage = (name: string) => schoolBySlug.has(slugify(name));

export const getStartup = (slug: string) => startups.find((s) => s.slug === slug);
export const getFounder = (slug: string) => founders.find((f) => f.slug === slug);
export const foundersOf = (rank: number) => founders.filter((f) => f.roles.some((r) => r.rank === rank));

export const counts = {
  startups: startups.length,
  coreFounders: coreFounders.length,
  knownFounders: knownFounders.length,
  schools: schools.length,
  withPhoto: founders.filter((f) => f.profile.image).length,
};
