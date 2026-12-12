"use client";

import { memo, useEffect, useRef, useState } from "react";
import { choices, displayCount, fieldRate, population, years } from "@/lib/fields";
import { FieldSelect } from "./field-select";
import "./comparison.css";

type Row = {
  name: string;
  slug: string;
  founders: number;
  startups: number;
  rate: number | null;
  alumni: number | null;
  living: boolean;
};

const metrics = ["rate", "field", "founders", "startups"] as const;
const labels = { rate: "All alumni", field: "By field", founders: "Founders", startups: "Startups" };
const number = (n: number) => n.toLocaleString("en-US");
const formatRate = (rate: number | null) => rate === null ? "—" : rate.toFixed(2);

// Interpolating between two contours gives the folds their changing line density.
const Contours = memo(function Contours() {
  return (
    <div className="atlas-art" aria-hidden="true">
      {["left", "right"].map(side => (
        <svg className={side} key={side} viewBox="0 0 500 800" preserveAspectRatio="none" fill="none">
          <defs>
            <linearGradient id={`ink-${side}`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#888" stopOpacity="0" />
              <stop offset=".36" stopColor="#161616" />
              <stop offset=".65" stopColor="#454545" />
              <stop offset="1" stopColor="#999" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g stroke={`url(#ink-${side})`} strokeWidth="1">
            {Array.from({ length: 54 }, (_, i) => {
              const t = i / 53;
              return (
                <path key={i} vectorEffect="non-scaling-stroke"
                  d={`M -30 ${42 + t * 290}
                      C ${310 - 220*t} ${110 + 385*t}, ${35 + 355*t} ${495 - 310*t}, ${275 - 190*t} ${516 - 62*t}
                      S ${525 - 370*t} ${540 + 224*t}, ${465 - 245*t} 838`} />
              );
            })}
          </g>
        </svg>
      ))}
    </div>
  );
});

function SchoolIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 9h20L12 3 2 9Zm3 3v6M10 12v6m4-6v6m5-6v6M3 21h18" />
    </svg>
  );
}

export function SchoolComparison({ schools, known, total }: {
  schools: Row[];
  known: number;
  total: number;
}) {
  const [first, setFirst] = useState("mit");
  const [second, setSecond] = useState("uc-berkeley");
  const [metric, setMetric] = useState<typeof metrics[number]>("rate");
  const [fieldId, setFieldId] = useState("engineering");
  const choice = choices.find(c => c.id === fieldId)!;
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hero = stage.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function paint() {
      frame = 0;
      const { top, height } = hero.getBoundingClientRect();
      const progress = reduced.matches ? 0 : Math.min(1, Math.max(0, -top / height));
      hero.style.setProperty("--travel", String(progress));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    paint();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);
  if (schools.length < 2) return null;

  const a = schools.find(s => s.slug === first) ?? schools[0];
  const b = schools.find(s => s.slug === second && s !== a) ?? schools.find(s => s !== a)!;
  const sorted = [...schools].sort((x, y) => x.name.localeCompare(y.name, "en"));
  const hasRates = a.rate != null && b.rate != null;
  const active = !hasRates && metric === "rate" ? "founders" : metric;
  const byField = active === "field";
  const group = (s: Row) => population(s.name, choice);
  const value = (s: Row) => active === "field" ? fieldRate(s.founders, group(s)) : s[active];
  const missing = [a, b].filter(s => value(s) == null);
  const available = missing.length === 0;
  const eligible = missing.length ? schools.filter(s => group(s)?.count) : [];
  const suggestion = [...new Set([a, b, ...eligible].filter(s => eligible.includes(s)))].slice(0, 2);
  const [high, low] = (value(a) ?? 0) >= (value(b) ?? 0) ? [a, b] : [b, a];
  const max = value(high) ?? 0;
  const min = value(low) ?? 0;
  const ratio = min ? max / min : null;
  const approximate = byField && [a,b].some(s => group(s)?.basis !== "exact");
  const tied = max === min && !approximate;
  const close = ratio !== null && ratio < 1.005;
  const result = tied ? "Tie" : close ? "≈1×" : ratio ? (approximate ? "≈" : "") + Number(ratio.toFixed(2)) + "×" : "+" + max;
  const unit = byField ? "founders per 100,000 " + choice.unit
    : active === "rate" ? "founders per 100,000 alumni" : active === "founders" ? "founders" : "startups";
  const difference = Math.abs(a.founders - b.founders);
  const smallerCount = Math.min(a.founders, b.founders);
  const format = (s: Row) => {
    const v = value(s);
    if (v == null) return "—";
    if (active === "founders" || active === "startups") return number(v);
    return (byField && group(s)?.basis !== "exact" ? "≈" : "") + formatRate(v);
  };

  return (
    <section className="atlas-comparison" aria-labelledby="compare-title">
      <div className="atlas-stage" ref={stage}>
        <Contours />
        <div className="atlas-focus">
          <h1 id="compare-title">How does your school stack up?</h1>
          <p className="atlas-intro">Compare founders across {total} startups in Paraform’s Talent Density Index.</p>
          <div className="atlas-pair">
            {[a, b].map((school, i) => (
              <label key={i} className="atlas-picker">
                <SchoolIcon />
                <span aria-hidden="true">{school.name}</span>
                <select
                  aria-label={i ? "Compare with" : "Your school"}
                  value={school.slug}
                  onChange={e => (i ? setSecond : setFirst)(e.target.value)}
                >
                  {sorted.map(s => (
                    <option key={s.slug} value={s.slug} disabled={s === (i ? a : b)}>{s.name}</option>
                  ))}
                </select>
              </label>
            ))}
            <span className="atlas-vs" aria-hidden="true">vs</span>
          </div>
          <div className="atlas-answer" aria-live="polite" aria-atomic="true">
            {!available ? (
              <div className="atlas-reveal">
                <p>{choice.level ? "No reported awards or missing data" : "No verified alumni total"} for {choice.name} at {missing.map(s => s.name).join(" and ")}.</p>
                {suggestion.length === 2 && (
                  <button type="button" className="link mt-3 cursor-pointer" onClick={() => {
                    setFirst(suggestion[0].slug);
                    setSecond(suggestion[1].slug);
                  }}>Compare {suggestion[0].name} and {suggestion[1].name}</button>
                )}
              </div>
            ) : (
              <div key={[a.slug,b.slug,active,fieldId].join(":")} className="atlas-reveal">
                <strong className="atlas-ratio" data-long={result.length > 5}>{result}</strong>
                <p>
                  {tied || close ? (
                    <>The schools have {tied ? "the same" : "nearly the same"} {active === "rate" || byField ? "rate of " : "number of "}{unit}.</>
                  ) : active === "startups" ? (
                    <>Founders from <b>{high.name}</b> appear at {max} startups, compared with {min} for <b>{low.name}</b>.</>
                  ) : (
                    <>{ratio ? "as many" : "more"} {unit}<br />at <b>{high.name}</b> {ratio ? "as" : "than"} at <b>{low.name}</b></>
                  )}
                </p>
              </div>
            )}
            {byField && (
              <small>
                Includes founders from every major.{" "}
                {choice.level ? `US degrees awarded in ${years}. One person can earn several degrees.`
                  : "Alumni groups vary by school. A + marks a minimum."}
              </small>
            )}
            {byField && available && (
              <small>{[a,b].map(s => s.name + " " + displayCount(group(s))).join(" · ")}</small>
            )}
            {byField && choice.level && available && Math.min(group(a)!.count, group(b)!.count) < 100 &&
              <small>Fewer than 100 degrees in a decade at one school. Small programs can produce extreme ratios.</small>}
            {available && smallerCount < 3 && <small>One school has just {smallerCount === 1 ? "one founder" : "two founders"} in this sample. The comparison is sensitive to small changes.</small>}
            {!hasRates && !byField && <small>Alumni totals are unavailable for {a.alumni ? b.name : b.alumni ? a.name : "both schools"}.</small>}
          </div>
          <div className="atlas-metrics" role="group" aria-label="Compare by">
            {metrics.map(key => (
              <button key={key} type="button" disabled={key === "rate" && !hasRates}
                aria-pressed={key === active} onClick={() => {
                  if (key === "field" && !byField && ![a,b].every(s => group(s)?.count)) {
                    const matched = choices.find(c => !c.level && [a,b].every(s => population(s.name, c)?.count));
                    if (matched) setFieldId(matched.id);
                  }
                  setMetric(key);
                }}>
                {labels[key]}
              </button>
            ))}
          </div>
          {byField && (
            <div className="mt-3">
              <FieldSelect value={fieldId} onChange={setFieldId} />
              {!available && !choice.level && choice.key === "cs" &&
                [a,b].every(s => population(s.name, choices.find(c => c.id === "bachelors:cs")!)?.count) && (
                <div><button className="link mt-2 cursor-pointer text-sm" onClick={() => setFieldId("bachelors:cs")}>
                  Compare these schools using CS bachelor’s degrees
                </button></div>
              )}
            </div>
          )}
        </div>
        <a className="atlas-scroll" href="#breakdown">
          <span aria-hidden="true" /> See the numbers
        </a>
      </div>

      <div className="atlas-breakdown" id="breakdown">
        <h2>Behind the comparison</h2>
        <p>
          {difference === 0 ? "Both schools have the same founder count."
            : difference === 1 ? "Just one founder separates these schools."
            : <>{a.founders > b.founders ? a.name : b.name} has {difference} more founders in this sample.</>}
          {" "}
          {byField ? "The field changes the comparison group only. Each school keeps its full founder count."
            : hasRates && a.alumni && b.alumni && a.alumni !== b.alumni ? (
            <>{a.alumni > b.alumni ? a.name : b.name} reports {number(Math.abs(a.alumni - b.alumni))} more alumni, so each founder contributes less to its rate.</>
          ) : "Each founder counts once at every school they attended."}
        </p>
        {available && <div className="atlas-bars">
          <h3>{byField ? "Founders per 100,000 " + choice.unit : active === "rate" ? "Founders per 100,000 alumni" : labels[active]}</h3>
          {[a, b].map(s => (
            <div key={s.slug}>
              <div className="flex items-baseline justify-between gap-4">
                <a className="link" href={`/schools/${s.slug}`}>{s.name}</a>
                <span className="num">{format(s)}</span>
              </div>
              <div className="atlas-track">
                <div style={{ width: max ? (value(s)! / max) * 100 + "%" : "0%" }} />
              </div>
            </div>
          ))}
        </div>}
        <table>
          <caption className="sr-only">School data for the selected pair</caption>
          <thead><tr><th>Measure</th><th>{a.name}</th><th>{b.name}</th></tr></thead>
          <tbody>
            <tr><th scope="row">Founders</th>{[a,b].map(s => <td key={s.slug}>{s.founders}</td>)}</tr>
            {byField && <>
              <tr>
                <th scope="row">{choice.unit}{choice.level && " · " + years}</th>
                {[a,b].map(s => {
                  const p = group(s);
                  return <td key={s.slug}>{displayCount(p)}
                    {p && <small><a className="link" href={p.url}>{p.scope}</a></small>}
                  </td>;
                })}
              </tr>
              <tr><th scope="row">Founders per 100k {choice.level ? "degrees" : "field alumni"}</th>
                {[a,b].map(s => <td key={s.slug}>{format(s)}</td>)}
              </tr>
            </>}
            <tr><th scope="row">Startups</th>{[a,b].map(s => <td key={s.slug}>{s.startups}</td>)}</tr>
            <tr><th scope="row">Reported alumni</th>{[a,b].map(s => (
              <td key={s.slug}>{s.alumni ? number(s.alumni) : "—"}{s.living && <small>living</small>}</td>
            ))}</tr>
            <tr><th scope="row">Founders per 100k alumni</th>{[a,b].map(s => <td key={s.slug}>{formatRate(s.rate)}</td>)}</tr>
          </tbody>
        </table>
        {byField && <div className="mt-4 text-sm text-muted">
          {choice.level && <p>Counts reflect the first major on each degree. Schools can classify similar programs differently.</p>}
          {!choice.level && [a,b].map(s => {
            const p = group(s);
            return p && <p key={s.slug}><b>{s.name}</b> · {p.evidence}</p>;
          })}
          <a className="link" href={`/schools?field=${encodeURIComponent(fieldId)}#fields`}>Explore all schools by field</a>
        </div>}
        <p className="atlas-method">
          The sample covers {known} founders and launch team members with known schools.{" "}
          {hasRates && a.living !== b.living && "Only one school specifies living alumni, so the rates are less comparable. "}
          These figures describe this group and can’t predict your odds of founding a startup.{" "}
          <a href="/methodology" className="link">Methodology</a>
        </p>
      </div>
    </section>
  );
}
