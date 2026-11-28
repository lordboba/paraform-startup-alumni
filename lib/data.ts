import foundersJson from "@/data/founders.json";
import startupsJson from "@/data/startups.json";
import employeesJson from "@/data/employees.json";
import profilesJson from "@/data/profiles.json";
import type { Founder, FounderRecord, Profile, School, Startup } from "./types";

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

function buildSchools(): School[] {
  const bySchool = new Map<string, Founder[]>();
  for (const founder of coreFounders) {
    for (const school of founder.schools) {
      if (!bySchool.has(school)) bySchool.set(school, []);
      bySchool.get(school)!.push(founder);
    }
  }
  return [...bySchool].map(([name, list]) => {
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
