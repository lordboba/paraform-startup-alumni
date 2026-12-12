import alumni from "@/data/field-alumni.json";
import degrees from "@/data/degree-counts.json";

export const alumniFields = {
  cs: "CS & computing",
  engineering: "Engineering",
  business: "Business",
  economics: "Economics",
  math: "Mathematics",
  science: "Science",
  environment: "Environment",
};

const degreeFields = {
  cs: "Computer science",
  computing: "Computing & information sciences",
  engineering: "Engineering",
  computerEngineering: "Computer engineering",
  electrical: "Electrical engineering",
  mechanical: "Mechanical engineering",
  business: "Business",
  math: "Math & statistics",
  economics: "Economics",
  biology: "Biological sciences",
  physical: "Physical sciences",
  physics: "Physics",
  all: "All fields",
};

type Field = keyof typeof alumniFields;
type DegreeField = keyof typeof degreeFields;
type Level = "bachelors" | "masters";
export const previousYears = degrees.priorYear + "–" + (degrees.firstYear - 1);
export const years = degrees.firstYear + "–" + degrees.lastYear;
export const fieldCounts = alumni as (typeof alumni[number] & { field: Field })[];
export const reportingSchools = new Set(alumni.map(row => row.school)).size;
export const degreeSchools = Object.keys(degrees.schools).length;
const sources = new Map(alumni.map(row => [row.school + ":" + row.field, row]));
const campuses = new Map(Object.entries(degrees.schools));

export type Population = {
  count: number;
  prior?: number;
  basis: string;
  scope: string;
  url: string;
  evidence: string;
};

type Choice = { id: string; name: string; unit: string; level: Level | null; key: string };
export const groups: { name: string; options: Choice[] }[] = [
  { name: "Reported alumni", options: Object.entries(alumniFields).map(([key, name]) => ({
    id: key, name, unit: name + " alumni", level: null, key,
  })) },
  ...(["bachelors", "masters"] as Level[]).map(level => {
    const award = level === "bachelors" ? "Bachelor’s" : "Master’s";
    return {
      name: award + " degrees · US " + years,
      options: Object.entries(degreeFields).map(([key, name]) => ({
        id: level + ":" + key, name, level, key,
        unit: award.toLowerCase() + " degrees " + (key === "all" ? "across all fields" : "in " + name),
      })),
    };
  }),
];

export const choices = groups.flatMap(group => group.options);

export function population(school: string, choice: typeof choices[number]): Population | null {
  if (!choice.level) {
    const source = sources.get(school + ":" + choice.key);
    if (!source) return null;
    return { ...source, scope: source.scope + (source.year ? ", " + source.year : "") };
  }
  const campus = campuses.get(school);
  if (!campus) return null;
  const count = campus[choice.level][choice.key as DegreeField];
  return {
    count, prior: campus[choice.level === "bachelors" ? "prior_bachelors" : "prior_masters"][choice.key as DegreeField],
    basis: "exact", scope: "IPEDS " + years,
    url: "https://nces.ed.gov/collegenavigator/?id=" + campus.unitId + "#programs",
    evidence: choice.unit + ", first major only.",
  };
}

export function displayCount(p: Population | null) {
  if (!p) return "—";
  return (p.basis === "about" ? "≈" : "") + p.count.toLocaleString("en-US") + (p.basis === "over" ? "+" : "");
}

export function fieldRate(founders: number, p: Population | null) {
  return p?.count ? (100_000 * founders) / p.count : null;
}
