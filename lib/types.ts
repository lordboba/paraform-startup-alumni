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
};
