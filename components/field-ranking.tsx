"use client";

import { useEffect, useState } from "react";
import { choices, displayCount, fieldRate, population, years } from "@/lib/fields";
import { FieldSelect } from "./field-select";
import { SortableTable } from "./sortable-table";

export function FieldRanking({ schools }: {
  schools: { name: string; founders: number; slug: string }[];
}) {
  const [id, setId] = useState("cs");
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("field");
    if (initial && choices.some(c => c.id === initial)) setId(initial);
  }, []);
  const choice = choices.find(c => c.id === id)!;
  const rows = schools.flatMap(s => {
    const p = population(s.name, choice);
    if (!p?.count) return [];
    const rate = fieldRate(s.founders, p)!;
    return [{
      id: s.slug, href: "/schools/" + s.slug + "#fields",
      values: { name: s.name, founders: s.founders, count: p.count, rate },
      text: { count: displayCount(p), rate: (p.basis === "exact" ? "" : "≈") + rate.toFixed(2) },
    }];
  });
  return (
    <div>
      <FieldSelect value={id} onChange={setId} />
      <p className="my-4 max-w-2xl text-sm text-muted">
        All founders per 100,000 {choice.unit} across {rows.length} schools with positive counts.{" "}
        {choice.level ? `US degrees awarded in ${years}, counting first majors only.`
          : "Schools define their alumni groups differently. A plus sign marks a lower bound. Rates using rounded figures are estimates."}{" "}
        Select a school for sources.
      </p>
      <SortableTable key={id} searchLabel="Search schools by field" initialSort="count" linkKey="name"
        columns={[
          { key: "name", label: "School" },
          { key: "founders", label: "Founders", numeric: true },
          { key: "count", label: choice.level ? "Degrees" : "Alumni", numeric: true },
          { key: "rate", label: "Per 100k", numeric: true, hideBelow: {
            min: { founders: 2 }, singular: "school with one founder", plural: "schools with one founder",
          } },
        ]} rows={rows} />
    </div>
  );
}
