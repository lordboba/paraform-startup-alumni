import { geoAlbersUsa, geoDistance, geoEqualEarth, geoPath, type GeoProjection } from "d3-geo";
import { feature } from "topojson-client";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import worldAtlas from "world-atlas/countries-110m.json";
import usAtlas from "us-atlas/states-10m.json";
import headquartersJson from "@/data/headquarters.json";
import locationsJson from "@/data/school-locations.json";
import populationsJson from "@/data/populations.json";
import { coreFounders, schools, startups } from "./data";
import type { Founder, MapRegion, MapSchool, MapView, Place } from "./types";

const EARTH_RADIUS_KM = 6371;
const WIDTH = 960;

type Located = Place & { school: string };
const locations = new Map((locationsJson as Located[]).map((row) => [row.school, row]));
const headquarters = new Map(
  (headquartersJson as (Place & { hq: string; metro: string | null })[]).map((row) => [row.hq, row]),
);
const hqOfRank = new Map(startups.map((s) => [s.rank, headquarters.get(s.hq)!]));
const hqNameOfRank = new Map(startups.map((s) => [s.rank, s.hq]));
const scoreOfRank = new Map(startups.map((s) => [s.rank, s.score]));

const slugOfSchool = new Map(schools.map((school) => [school.name, school.slug]));

const km = (a: Place, b: Place) => geoDistance([a.lng, a.lat], [b.lng, b.lat]) * EARTH_RADIUS_KM;

const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** One founder's time at one school, tied to one startup they founded. */
type Tie = { founder: Founder; school: string; rank: number; place: Located };

const ties: Tie[] = coreFounders.flatMap((founder) => {
  const coreRanks = new Set(founder.roles.filter((r) => r.roster === "core").map((r) => r.rank));
  return founder.education
    .filter((e) => e.status === "included" && coreRanks.has(e.rank) && locations.has(e.school))
    .map((e) => ({ founder, school: e.school, rank: e.rank, place: locations.get(e.school)! }));
});

/**
 * Median distance from school to headquarters, one figure per founder: a founder with several
 * schools or startups in the set counts once, at their own average.
 */
function medianKm(list: Tie[]) {
  const byFounder = new Map<string, number[]>();
  for (const tie of list) {
    if (!byFounder.has(tie.founder.slug)) byFounder.set(tie.founder.slug, []);
    byFounder.get(tie.founder.slug)!.push(km(tie.place, hqOfRank.get(tie.rank)!));
  }
  return median([...byFounder.values()].map((d) => d.reduce((sum, x) => sum + x, 0) / d.length));
}

const tiesOfFounder = new Map<string, Tie[]>();
for (const tie of ties) {
  if (!tiesOfFounder.has(tie.founder.slug)) tiesOfFounder.set(tie.founder.slug, []);
  tiesOfFounder.get(tie.founder.slug)!.push(tie);
}

const tiesOfRank = new Map<number, Tie[]>();
for (const tie of ties) {
  if (!tiesOfRank.has(tie.rank)) tiesOfRank.set(tie.rank, []);
  tiesOfRank.get(tie.rank)!.push(tie);
}

/** The schooling of everyone who co-founded a startup with the founders in a set of ties. */
function coFounderTies(list: Tie[]) {
  const seen = new Set<string>();
  return list.flatMap((tie) => {
    const key = `${tie.founder.slug}|${tie.rank}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return tiesOfRank.get(tie.rank)!.filter((other) => other.founder.slug !== tie.founder.slug);
  });
}

/** Distinct founders per name, largest first. */
function tally(list: Tie[], nameOf: (tie: Tie) => string) {
  const byName = new Map<string, Set<string>>();
  for (const tie of list) {
    const name = nameOf(tie);
    if (!byName.has(name)) byName.set(name, new Set());
    byName.get(name)!.add(tie.founder.slug);
  }
  return [...byName]
    .map(([name, people]) => ({ name, founders: people.size }))
    .sort((a, b) => b.founders - a.founders || a.name.localeCompare(b.name));
}

/** Founders with at least one startup headquartered in the Bay Area. */
const builtInBayArea = new Set(
  coreFounders
    .filter((f) => f.roles.some((r) => r.roster === "core" && hqOfRank.get(r.rank)!.metro === "Bay Area"))
    .map((f) => f.slug),
);

/** Headquarters reached from a set of ties, by distinct founder, largest first. */
function flows(list: Tie[]) {
  const byHq = new Map<string, Set<string>>();
  for (const tie of list) {
    const hq = hqNameOfRank.get(tie.rank)!;
    if (!byHq.has(hq)) byHq.set(hq, new Set());
    byHq.get(hq)!.add(tie.founder.slug);
  }
  return [...byHq]
    .map(([hq, people]) => ({ hq, founders: people.size }))
    .sort((a, b) => b.founders - a.founders || a.hq.localeCompare(b.hq));
}

type Level = {
  idOf: (place: Place) => string | null;
  /** What to call a place at this level; a school outside every region falls back to its country. */
  nameOf: (place: Place) => string;
  populations: { id: string; name: string; population: number }[];
};

function buildRegions(level: Level): MapRegion[] {
  const population = new Map(level.populations.map((row) => [row.id, row]));
  const ids = new Set<string>();
  for (const tie of ties) {
    const id = level.idOf(tie.place);
    if (id) ids.add(id);
  }
  for (const hq of headquarters.values()) {
    const id = level.idOf(hq);
    if (id) ids.add(id);
  }

  return [...ids].map((id) => {
    const mine = ties.filter((tie) => level.idOf(tie.place) === id);
    const educated = new Set(mine.map((tie) => tie.founder.slug));
    const ranks = [...new Set(mine.map((tie) => tie.rank))];
    const built = new Set(
      coreFounders
        .filter((f) => f.roles.some((r) => r.roster === "core" && level.idOf(hqOfRank.get(r.rank)!) === id))
        .map((f) => f.slug),
    );
    const stayed = [...educated].filter((slug) => built.has(slug)).length;
    const bySchool = new Map<string, Set<string>>();
    for (const tie of mine) {
      if (!bySchool.has(tie.school)) bySchool.set(tie.school, new Set());
      bySchool.get(tie.school)!.add(tie.founder.slug);
    }
    const ranked = [...bySchool].map(([name, people]) => ({ name, founders: people.size }));
    ranked.sort((a, b) => b.founders - a.founders || a.name.localeCompare(b.name));
    // Founders who also studied outside this place, and where.
    const otherPlaces = new Map<string, Set<string>>();
    for (const slug of educated) {
      for (const tie of tiesOfFounder.get(slug)!) {
        if (level.idOf(tie.place) === id) continue;
        const name = level.nameOf(tie.place);
        if (!otherPlaces.has(name)) otherPlaces.set(name, new Set());
        otherPlaces.get(name)!.add(slug);
      }
    }
    const elsewhere = new Set([...otherPlaces.values()].flatMap((slugs) => [...slugs]));
    const toBayArea = [...educated].filter((slug) => builtInBayArea.has(slug)).length;
    // Each founder weighs as much as the mean score of the startups they founded after studying here.
    const ranksOfFounder = new Map<string, Set<number>>();
    for (const tie of mine) {
      if (!ranksOfFounder.has(tie.founder.slug)) ranksOfFounder.set(tie.founder.slug, new Set());
      ranksOfFounder.get(tie.founder.slug)!.add(tie.rank);
    }
    const weighted = [...ranksOfFounder.values()].reduce(
      (sum, own) => sum + [...own].reduce((s, rank) => s + scoreOfRank.get(rank)!, 0) / own.size,
      0,
    );
    const partners = tally(
      coFounderTies(mine).filter((tie) => level.idOf(tie.place) !== id),
      (tie) => level.nameOf(tie.place),
    );
    const people = population.get(id)!;
    return {
      id,
      name: people.name,
      founders: educated.size,
      schools: ranked.length,
      startups: ranks.length,
      perMillion: educated.size ? (educated.size / people.population) * 1e6 : null,
      built: built.size,
      net: built.size - educated.size,
      stayed: educated.size ? stayed / educated.size : null,
      bayArea: educated.size ? toBayArea / educated.size : null,
      elsewhere: educated.size ? elsewhere.size / educated.size : null,
      alsoStudied: [...otherPlaces]
        .map(([name, slugs]) => ({ name, founders: slugs.size }))
        .sort((a, b) => b.founders - a.founders || a.name.localeCompare(b.name)),
      topShare: educated.size ? ranked[0].founders / educated.size : null,
      weighted,
      reach: partners.length,
      km: medianKm(mine),
      meanScore: ranks.length ? ranks.reduce((sum, rank) => sum + scoreOfRank.get(rank)!, 0) / ranks.length : null,
      topSchool: ranked[0]?.name ?? null,
      schoolList: ranked,
      flows: flows(mine),
    };
  });
}

function buildView(
  key: MapView["key"],
  label: string,
  noun: MapView["noun"],
  collection: FeatureCollection<Geometry, { name: string }>,
  projection: GeoProjection,
  level: Level,
): MapView {
  projection.fitWidth(WIDTH, collection);
  const path = geoPath(projection).digits(1);
  const height = Math.ceil(path.bounds(collection)[1][1]);
  const project = (place: Place) => {
    const point = projection([place.lng, place.lat]);
    return point ? { x: Math.round(point[0] * 10) / 10, y: Math.round(point[1] * 10) / 10 } : null;
  };

  const mapSchools: MapSchool[] = schools.flatMap((school) => {
    const place = locations.get(school.name);
    const point = place && project(place);
    const regionId = place && level.idOf(place);
    if (!place || !point || !regionId) return [];
    const mine = ties.filter((tie) => tie.school === school.name);
    const partners = tally(
      coFounderTies(mine).filter((tie) => tie.school !== school.name),
      (tie) => tie.school,
    );
    return [
      {
        slug: school.slug,
        name: school.name,
        ...point,
        regionId,
        founders: school.founders.length,
        startups: school.startups.length,
        perStudents: school.perStudents?.rate ?? null,
        perAlumni: school.perAlumni?.rate ?? null,
        km: medianKm(mine),
        flows: flows(mine),
        reach: partners.length,
        partners: partners.map((partner) => ({ ...partner, slug: slugOfSchool.get(partner.name) ?? null })),
        employees: school.employeeProfiles,
      },
    ];
  });

  const hqs: MapView["hqs"] = {};
  for (const [name, place] of headquarters) {
    const point = project(place);
    if (point) hqs[name] = point;
  }

  return {
    key,
    label,
    noun,
    width: WIDTH,
    height,
    shapes: collection.features.flatMap((f) => {
      const d = path(f);
      return d ? [{ id: String(f.id), name: f.properties.name, d }] : [];
    }),
    regions: buildRegions(level).sort((a, b) => b.founders - a.founders || a.name.localeCompare(b.name)),
    schools: mapSchools.sort((a, b) => b.founders - a.founders),
    hqs,
  };
}

type Atlas = Parameters<typeof feature>[0];
const collect = (atlas: unknown, object: string) => {
  const topology = atlas as Atlas;
  return feature(topology, topology.objects[object]) as unknown as FeatureCollection<Geometry, { name: string }>;
};

const world = collect(worldAtlas, "countries");
// Antarctica has no schools and would take a fifth of the frame.
world.features = world.features.filter((f: Feature) => f.id !== "010");

export const mapViews: MapView[] = [
  buildView("world", "World", "country", world, geoEqualEarth(), {
    idOf: (place) => place.countryId,
    nameOf: (place) => place.country,
    populations: populationsJson.countries,
  }),
  buildView("us", "United States", "state", collect(usAtlas, "states"), geoAlbersUsa(), {
    idOf: (place) => place.stateId,
    nameOf: (place) => place.state ?? place.country,
    populations: populationsJson.states,
  }),
];

export const populationSource = populationsJson.source;
