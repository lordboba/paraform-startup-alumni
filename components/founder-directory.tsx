"use client";

import { useMemo, useState } from "react";
import { FounderCard, type FounderCardData } from "./founder-card";

const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

const selectClass =
  "h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink transition-colors hover:border-faint sm:w-auto sm:max-w-56";

export function FounderDirectory({
  founders,
  schools,
  startups,
  initialSchool = "",
  initialStartup = "",
}: {
  founders: FounderCardData[];
  schools: string[];
  startups: string[];
  initialSchool?: string;
  initialStartup?: string;
}) {
  const [query, setQuery] = useState("");
  const [school, setSchool] = useState(initialSchool);
  const [startup, setStartup] = useState(initialStartup);

  const results = useMemo(() => {
    const q = fold(query.trim());
    return founders.filter(
      (f) =>
        (!school || f.schools.includes(school)) &&
        (!startup || f.startups.includes(startup)) &&
        (!q || fold([f.name, ...f.startups, ...f.schools].join(" ")).includes(q)),
    );
  }, [founders, query, school, startup]);

  const filtered = Boolean(query || school || startup);

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search founders"
          aria-label="Search founders"
          className="h-10 w-full rounded-md border border-line px-3 text-sm placeholder:text-faint hover:border-faint sm:max-w-xs"
        />
        <select aria-label="Filter by school" value={school} onChange={(e) => setSchool(e.target.value)} className={selectClass}>
          <option value="">All schools</option>
          {schools.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select aria-label="Filter by startup" value={startup} onChange={(e) => setStartup(e.target.value)} className={selectClass}>
          <option value="">All startups</option>
          {startups.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <p className="text-sm text-muted sm:ml-auto" aria-live="polite">
          <span className="num">{results.length}</span> {results.length === 1 ? "founder" : "founders"}
          {filtered ? (
            <button
              type="button"
              className="link ml-3"
              onClick={() => {
                setQuery("");
                setSchool("");
                setStartup("");
              }}
            >
              Clear
            </button>
          ) : null}
        </p>
      </div>

      {results.length ? (
        <ul className="mt-4 grid grid-cols-1 gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {results.map((founder) => (
            <FounderCard key={founder.slug} founder={founder} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 border-t border-line py-12 text-muted">No founders match those filters.</p>
      )}
    </div>
  );
}
