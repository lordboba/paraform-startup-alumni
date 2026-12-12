"use client";

import { useState } from "react";

type Row = {
  name: string;
  slug: string;
  founders: number;
  startups: number;
  rate: number | null;
  alumni: number | null;
  living: boolean;
};

const metrics = ["rate", "founders", "startups"] as const;
const labels = { rate: "Per 100k alumni", founders: "Founders", startups: "Startups" };

export function SchoolComparison({ schools, known, total }: {
  schools: Row[];
  known: number;
  total: number;
}) {
  const [first, setFirst] = useState("mit");
  const [second, setSecond] = useState("uc-berkeley");
  const [metric, setMetric] = useState<typeof metrics[number]>("rate");
  if (schools.length < 2) return null;

  const a = schools.find(s => s.slug === first) ?? schools[0];
  const b = schools.find(s => s.slug === second && s !== a) ?? schools.find(s => s !== a)!;
  const sorted = [...schools].sort((x, y) => x.name.localeCompare(y.name, "en"));
  const hasRates = a.rate != null && b.rate != null;
  const active = !hasRates && metric === "rate" ? "founders" : metric;
  const [high, low] = a[active]! >= b[active]! ? [a, b] : [b, a];
  const max = high[active]!;
  const min = low[active]!;
  const ratio = min ? max / min : null;
  const unit = active === "rate" ? "founders per 100,000 alumni"
    : active === "founders" ? "founders" : "ranked startups represented by their founders";
  const tied = max === min;
  const close = ratio !== null && ratio < 1.005;

  return (
    <section className="py-10 sm:py-14" aria-labelledby="compare-title">
      <h1 id="compare-title" className="max-w-3xl text-4xl font-medium leading-[1.06] tracking-tight sm:text-5xl">
        How does your school stack up among startup founders?
      </h1>
      <p className="mt-4 max-w-2xl text-muted">
        Compare {schools.length} schools attended by {known} founders and launch team members across the {total} startups in Paraform’s Talent Density Index.
      </p>
      <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5">
        {[a, b].map((school, i) => (
          <label key={i} className="min-w-0 text-sm text-muted">
            {i ? "Compare with" : "Your school"}
            <span className="relative mt-1.5 block">
              <select
                className="w-full cursor-pointer appearance-none truncate rounded-lg border border-line bg-white py-3 pl-3 pr-9 text-base font-medium text-ink sm:text-xl"
                value={school.slug}
                onChange={e => (i ? setSecond : setFirst)(e.target.value)}
              >
                {sorted.map(s => <option key={s.slug} value={s.slug} disabled={s === (i ? a : b)}>{s.name}</option>)}
              </select>
              <span aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-2 -translate-y-2 rotate-45 border-r-2 border-b-2" />
            </span>
          </label>
        ))}
      </div>
      <div className="mt-5 rounded-xl bg-wash p-4 sm:p-7">
        <div className="flex flex-wrap gap-1.5">
          {metrics.map(key => (
            <button key={key} type="button" disabled={key === "rate" && !hasRates}
              aria-pressed={key === active} onClick={() => setMetric(key)}
              className="cursor-pointer rounded-md border border-line bg-white px-3 py-2 text-sm disabled:cursor-default disabled:opacity-50 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">
              {labels[key]}
            </button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div className="my-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
            <strong className="text-5xl font-medium tracking-tight text-blue-700 sm:text-6xl">
              {tied ? "Tie" : close ? "≈1×" : ratio ? ratio.toFixed(2) + "×" : "+" + max}
            </strong>
            <p className="max-w-lg text-lg leading-snug tracking-tight sm:text-xl">
              {tied || close
                ? <>The two schools have {tied ? "the same" : "nearly the same"} number of {unit} in this sample.</>
                : active === "startups"
                  ? <>Founders from {high.name} appear at {max} of {total} startups, compared with {min} for {low.name}.</>
                  : <>{high.name} has more {unit} than {low.name} in this sample.</>}
            </p>
          </div>
          {[a, b].map(s => (
            <div key={s.slug} className="mt-4">
              <div className="flex items-baseline justify-between gap-3">
                <a className="link font-medium" href={`/schools/${s.slug}`}>{s.name}</a>
                <span className="num">{active === "rate" ? s.rate!.toFixed(2) : s[active]}</span>
              </div>
              <div className="my-1.5 h-2 rounded-full bg-black/5">
                <div className={`h-full rounded-full ${s === high || tied ? "bg-blue-700" : "bg-slate-500"}`}
                  style={{ width: max ? (s[active]! / max) * 100 + "%" : "0%" }} />
              </div>
              <p className="text-sm text-muted">
                {s.founders} {s.founders === 1 ? "founder" : "founders"} · {s.startups} {s.startups === 1 ? "startup" : "startups"}
                {s.alumni ? " · " + s.alumni.toLocaleString("en-US") + (s.living ? " living alumni" : " reported alumni") : " · Alumni total unavailable"}
              </p>
            </div>
          ))}
          <p className="mt-6 text-sm text-muted">
            {!hasRates && "Both alumni totals are needed for a rate comparison. "}
            {active === "rate" && a.living !== b.living && "Only one school specifies living alumni. "}
            {Math.min(a.founders, b.founders) < 3 && "One or two founders can swing this comparison. "}
            These figures describe representation in this sample. They can’t predict your odds of founding a startup.{" "}
            <a href="/methodology" className="link">Methodology</a>
          </p>
        </div>
      </div>
    </section>
  );
}
