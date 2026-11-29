export type Startup = {
  rank: number;
  slug: string;
  name: string;
  score: number;
  headcount: number;
  hq: string;
  coreFounderRoles: number;
  rolesWithEducation: number;
  alternativeRoles: number;
  employeeEvidence: string;
  employeeExamples: number;
  networkBoundRows: number;
};

export type FounderRole = {
  rank: number;
  roster: "core" | "alternative";
  note: string | null;
  source: string;
};

export type EducationRecord = {
  rank: number;
  school: string;
  status: "included" | "excluded" | "sensitivity";
  note: string | null;
  source: string;
};

export type ProfileLinks = {
  linkedin?: string;
  x?: string;
  github?: string;
  website?: string;
  wikipedia?: string;
};

export type Profile = {
  image?: string;
  imageCredit?: { label: string; url: string };
  links?: ProfileLinks;
};

export type FounderRecord = {
  slug: string;
  name: string;
  roles: FounderRole[];
  education: EducationRecord[];
};

/** A founder joined with their profile and the fields every view needs. */
export type Founder = FounderRecord & {
  profile: Profile;
  isCore: boolean;
  /** Distinct schools that count toward the charts. */
  schools: string[];
  startups: Startup[];
};

/** Published size figures for one school, used as per-capita denominators. */
export type SchoolSize = {
  school: string;
  fullName: string;
  /** Total enrolled students, undergraduate and graduate. */
  enrollment: number | null;
  enrollmentYear: string | null;
  enrollmentSource: string | null;
  /** Alumni as the school reports them. */
  alumni: number | null;
  /** "living" when the school says living alumni; "total" when it gives an alumni count without saying so. */
  alumniBasis: "living" | "total" | null;
  alumniYear: string | null;
  alumniSource: string | null;
  note: string | null;
};

/** A per-capita founder rate and how it compares with every school pooled. */
export type FounderRate = {
  /** Founders per `RATE_BASE` people in the denominator. */
  rate: number;
  /** This rate divided by the pooled rate of all schools with a figure. 1 is average. */
  index: number;
};

export type School = {
  slug: string;
  name: string;
  founders: Founder[];
  /** Share of core founders with at least one documented school. */
  founderShare: number;
  startups: Startup[];
  /** Mean Paraform score of the ranked entries its founders started. */
  meanScore: number | null;
  /** Employee profiles at Anthropic, OpenAI and Thinking Machines Lab (Trayo). */
  employeeProfiles: number | null;
  employeeShare: number | null;
  size: SchoolSize | null;
  /** Founders per 10,000 enrolled students. */
  perStudents: FounderRate | null;
  /** Founders per 100,000 alumni. */
  perAlumni: FounderRate | null;
};
