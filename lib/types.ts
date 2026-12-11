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

/** A point on the map with the regions it falls in. */
export type Place = {
  lat: number;
  lng: number;
  country: string;
  countryId: string;
  state: string | null;
  stateId: string | null;
  source: string;
  note?: string;
};

/** Founders who went on to build at one headquarters city. */
export type Flow = { hq: string; founders: number };

/** A country or US state, with everything the map ranks it by. */
export type MapRegion = {
  id: string;
  name: string;
  /** Distinct founders who studied here. */
  founders: number;
  schools: number;
  startups: number;
  /** Founders who studied here per million residents. */
  perMillion: number | null;
  /** Distinct founders of startups headquartered here. */
  built: number;
  /** Founders who built here minus founders who studied here. */
  net: number;
  /** Share of founders who studied here and also built a startup here. */
  stayed: number | null;
  /** Share of founders who studied here with a startup headquartered in the Bay Area. */
  bayArea: number | null;
  /** Share of founders who studied here and also studied somewhere outside it. */
  elsewhere: number | null;
  /** The other places those founders studied, by distinct founder, largest first. */
  alsoStudied: { name: string; founders: number }[];
  /** Share of founders who studied here that attended its largest school. */
  topShare: number | null;
  /** Founders who studied here, each weighted by the mean score of the startups they founded. */
  weighted: number;
  /** Other places whose alumni co-founded a startup with founders who studied here. */
  reach: number;
  /** Median distance from school to the startup's headquarters. */
  km: number | null;
  meanScore: number | null;
  topSchool: string | null;
  schoolList: { name: string; founders: number }[];
  flows: Flow[];
};

export type MapSchool = {
  slug: string;
  name: string;
  x: number;
  y: number;
  regionId: string;
  founders: number;
  startups: number;
  perStudents: number | null;
  perAlumni: number | null;
  km: number | null;
  flows: Flow[];
  /** Other schools whose alumni co-founded a startup with this school's founders. */
  reach: number;
  /** Those schools, by distinct co-founder, largest first. */
  partners: { name: string; slug: string | null; founders: number }[];
  /** Employee profiles at Anthropic, OpenAI and Thinking Machines Lab, for the 15 schools in that panel. */
  employees: number | null;
};

/** One projected map: every outline, plus the regions and schools that carry data. */
export type MapView = {
  key: "world" | "us";
  label: string;
  noun: "country" | "state";
  width: number;
  height: number;
  shapes: { id: string; name: string; d: string }[];
  regions: MapRegion[];
  schools: MapSchool[];
  /** Headquarters cities that fall inside this map. */
  hqs: Record<string, { x: number; y: number }>;
};
