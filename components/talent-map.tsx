"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { SortableTable } from "./sortable-table";
import { num, pct, rate, score } from "@/lib/format";
import type { Flow, MapRegion, MapSchool, MapView } from "@/lib/types";

/* Colour. Regions carry magnitude in one blue ramp, or polarity in blue and red around a grey zero. */
const BLUES = ["#cce3fd", "#84b9f3", "#338ced", "#1b64be", "#0e3d7e"];
const DIVERGING = ["#d43a3b", "#f08b8b", "#f9d0d0", "#d9d9d6", "#b6d5f8", "#519ced", "#1757ac"];
const UNRANKED = "#d9d9d6";
const EMPTY = "#f1f1ef";
const INK = "#111111";

const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : "0");
const lowerFirst = (text: string) => text[0].toLowerCase() + text.slice(1);
const weight = (value: number) => value.toFixed(value < 10 ? 2 : 1);
const distance = (value: number) => `${num(Math.round(value))} km`;

type RegionMetric = {
  key: "founders" | "weighted" | "perMillion" | "net" | "stayed" | "bayArea" | "elsewhere" | "topShare" | "reach" | "km";
  label: string;
  value: (region: MapRegion) => number | null;
  format: (value: number) => string;
  diverging?: boolean;
  /** Founders a region needs before it is ranked on this measure. */
  min?: number;
  /** Set on a noisier measure kept out of the main list: why to read it with care. */
  advanced?: string;
};

/** A rate needs two founders; a share of founders moves in steps too coarse to rank below five. */
const RATE_MIN = 2;
const SHARE_MIN = 5;

const REGION_METRICS: RegionMetric[] = [
  { key: "founders", label: "Founders who studied there", value: (r) => r.founders || null, format: num },
  { key: "perMillion", label: "Founders per million residents", value: (r) => r.perMillion, format: rate, min: RATE_MIN },
  { key: "net", label: "Net flow: built there minus studied there", value: (r) => r.net, format: signed, diverging: true },
  { key: "stayed", label: "Share who built where they studied", value: (r) => r.stayed, format: (v) => pct(v, 0), min: SHARE_MIN },
  { key: "bayArea", label: "Share whose startup is in the Bay Area", value: (r) => r.bayArea, format: (v) => pct(v, 0), min: SHARE_MIN },
  { key: "elsewhere", label: "Share who also studied somewhere else", value: (r) => r.elsewhere, format: (v) => pct(v, 0), min: SHARE_MIN },
  { key: "km", label: "Median distance from school to headquarters", value: (r) => r.km, format: distance, min: RATE_MIN },
  {
    key: "topShare",
    label: "Share from its largest school",
    value: (r) => r.topShare,
    format: (v) => pct(v, 0),
    min: SHARE_MIN,
    advanced: "A place with a single school scores 100% by construction.",
  },
  {
    key: "reach",
    label: "Other places its founders co-founded with",
    value: (r) => (r.founders ? r.reach : null),
    format: num,
    advanced: "Grows with the size of founding teams: one startup with a dozen founders adds many places at once.",
  },
  {
    key: "weighted",
    label: "Founders weighted by startup score",
    value: (r) => r.weighted || null,
    format: weight,
    advanced: "Follows the plain founder count almost exactly, because startup scores span only 0.66 to 0.82.",
  },
];

type SchoolMetric = {
  key: "founders" | "perStudents" | "perAlumni" | "reach" | "employees";
  label: string;
  /** How the figure reads after its value in a tooltip. */
  short: string;
  value: (school: MapSchool) => number | null;
  format: (value: number) => string;
  /** Not ranked for a school with a single founder. */
  thin?: boolean;
  /** What a school without a ranked figure is, for the legend. */
  unranked?: string;
  /** Set on a noisier measure kept out of the main list: why to read it with care. */
  advanced?: string;
};

const ONE_FOUNDER_SCHOOL = "School with one founder, not ranked";

const SCHOOL_METRICS: SchoolMetric[] = [
  { key: "founders", label: "Founders", short: "founders", value: (s) => s.founders, format: num },
  {
    key: "perStudents",
    label: "Founders per 10,000 students",
    short: "per 10,000 students",
    value: (s) => s.perStudents,
    format: rate,
    thin: true,
    unranked: ONE_FOUNDER_SCHOOL,
  },
  {
    key: "perAlumni",
    label: "Founders per 100,000 alumni",
    short: "per 100,000 alumni",
    value: (s) => s.perAlumni,
    format: rate,
    thin: true,
    unranked: ONE_FOUNDER_SCHOOL,
  },
  {
    key: "employees",
    label: "Employees at three AI labs",
    short: "employee profiles at three AI labs",
    value: (s) => s.employees,
    format: num,
    unranked: "School outside the 15-school employee panel",
  },
  {
    key: "reach",
    label: "Other schools its founders co-founded with",
    short: "other schools co-founded with",
    value: (s) => s.reach,
    format: num,
    advanced: "Grows with the size of founding teams: one startup with a dozen founders adds many schools at once.",
  },
];

type Bin = { color: string; low: number; high: number };

/**
 * Sorts values into up to five classes and reports what each class holds. The breaks split the
 * distinct values evenly, so a crowd of places tied on 1 or 2 cannot swallow the scale.
 */
function sequentialBins(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const distinct = [...new Set(sorted)];
  const cuts: number[] = [];
  for (let i = 1; i < BLUES.length; i++) {
    const cut = distinct[Math.floor((i * distinct.length) / BLUES.length)];
    if (cut > distinct[0] && !cuts.includes(cut)) cuts.push(cut);
  }
  const index = (value: number) => cuts.filter((cut) => value >= cut).length;
  const color = (value: number) => BLUES[cuts.length ? Math.round((index(value) * (BLUES.length - 1)) / cuts.length) : 2];
  return { color, legend: legendOf(sorted, color) };
}

function divergingBins(values: number[]) {
  const index = (v: number) => (v <= -10 ? 0 : v <= -3 ? 1 : v < 0 ? 2 : v === 0 ? 3 : v < 3 ? 4 : v < 10 ? 5 : 6);
  const color = (value: number) => DIVERGING[index(value)];
  return { color, legend: legendOf([...values].sort((a, b) => a - b), color) };
}

function legendOf(sorted: number[], color: (value: number) => string): Bin[] {
  const bins: Bin[] = [];
  for (const value of sorted) {
    const last = bins[bins.length - 1];
    if (last && last.color === color(value)) last.high = value;
    else bins.push({ color: color(value), low: value, high: value });
  }
  return bins;
}

type Transform = { k: number; x: number; y: number };
const HOME: Transform = { k: 1, x: 0, y: 0 };
const MAX_ZOOM = 14;

type Selection = { kind: "region" | "school"; id: string } | null;
type Hover = { kind: "region" | "school"; id: string; left: number; top: number; flip: boolean } | null;

export function TalentMap({ views }: { views: MapView[] }) {
  const [viewKey, setViewKey] = useState<MapView["key"]>(views[0].key);
  const [colorKey, setColorKey] = useState<RegionMetric["key"]>("founders");
  const [sizeKey, setSizeKey] = useState<SchoolMetric["key"]>("founders");
  const [transform, setTransform] = useState<Transform>(HOME);
  const [selection, setSelection] = useState<Selection>(null);
  const [hover, setHover] = useState<Hover>(null);
  const [columnSet, setColumnSet] = useState<ColumnSet>("main");

  const view = views.find((v) => v.key === viewKey)!;
  const colorBy = REGION_METRICS.find((m) => m.key === colorKey)!;
  const sizeBy = SCHOOL_METRICS.find((m) => m.key === sizeKey)!;
  const regionById = useMemo(() => new Map(view.regions.map((r) => [r.id, r])), [view]);
  const schoolBySlug = useMemo(() => new Map(view.schools.map((s) => [s.slug, s])), [view]);

  const svgRef = useRef<SVGSVGElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, startX: 0, startY: 0, x: 0, y: 0 });

  const clamp = (t: Transform): Transform => {
    const k = Math.min(MAX_ZOOM, Math.max(1, t.k));
    return {
      k,
      x: Math.min(0, Math.max(view.width * (1 - k), t.x)),
      y: Math.min(0, Math.max(view.height * (1 - k), t.y)),
    };
  };

  /** Zooms by a factor around a point given in map units; the centre of the frame by default. */
  const zoomBy = (factor: number, cx = view.width / 2, cy = view.height / 2) =>
    setTransform((t) => {
      const k = Math.min(MAX_ZOOM, Math.max(1, t.k * factor));
      const ratio = k / t.k;
      return clamp({ k, x: cx - (cx - t.x) * ratio, y: cy - (cy - t.y) * ratio });
    });

  const fitTo = (points: { x: number; y: number }[]) => {
    if (!points.length) return;
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const w = Math.max(70, Math.max(...xs) - Math.min(...xs));
    const h = Math.max(50, Math.max(...ys) - Math.min(...ys));
    const k = Math.min(8, 0.62 * Math.min(view.width / w, view.height / h));
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
    const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    setTransform(clamp({ k, x: view.width / 2 - k * cx, y: view.height / 2 - k * cy }));
  };

  // Zoom on pinch or Ctrl/⌘ + scroll only, so the page still scrolls past the map.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const box = svg.getBoundingClientRect();
      const cx = ((event.clientX - box.left) / box.width) * view.width;
      const cy = ((event.clientY - box.top) / box.height) * view.height;
      zoomBy(Math.exp(-event.deltaY * 0.01), cx, cy);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  });

  const switchView = (key: MapView["key"]) => {
    setViewKey(key);
    setTransform(HOME);
    setSelection(null);
    setHover(null);
  };

  /** Selecting a place frames its schools together with the headquarters their founders reached. */
  const select = (next: Selection, reveal = false) => {
    setSelection(next);
    if (next?.kind === "region") {
      const members = view.schools.filter((s) => s.regionId === next.id);
      const reachedHqs = members.flatMap((s) => s.flows.flatMap((flow) => (view.hqs[flow.hq] ? [view.hqs[flow.hq]] : [])));
      fitTo([...members, ...reachedHqs]);
    }
    if (next && reveal) frameRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  /* Region colours */
  const ranked = (region: MapRegion) => colorBy.value(region) != null && region.founders >= (colorBy.min ?? 0);
  const scale = useMemo(() => {
    const values = view.regions.filter(ranked).map((r) => colorBy.value(r)!);
    return colorBy.diverging ? divergingBins(values) : sequentialBins(values);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, colorKey]);
  const hasUnranked = view.regions.some((r) => !ranked(r) && r.founders > 0);
  const inOrder = view.regions.filter(ranked).sort((a, b) => colorBy.value(b)! - colorBy.value(a)! || a.name.localeCompare(b.name));
  const rankedCount = inOrder.length;
  // A net flow has two ends worth reading, so show the largest gains and the largest losses.
  const twoEnded = Boolean(colorBy.diverging) && rankedCount > LISTED;
  const leaders = twoEnded ? [...inOrder.slice(0, LISTED / 2), ...inOrder.slice(-LISTED / 2)] : inOrder.slice(0, LISTED);
  const fillOf = (id: string) => {
    const region = regionById.get(id);
    if (!region) return EMPTY;
    return ranked(region) ? scale.color(colorBy.value(region)!) : region.founders ? UNRANKED : EMPTY;
  };

  /* School circles: area carries the value. A one-founder school is not ranked on a per-capita rate. */
  const sized = (school: MapSchool) => sizeBy.value(school) != null && !(sizeBy.thin && school.founders < 2);
  const largest = Math.max(...view.schools.filter(sized).map((s) => sizeBy.value(s)!));
  const radiusOf = (school: MapSchool) => (sized(school) ? 3 + 15 * Math.sqrt(sizeBy.value(school)! / largest) : 2.5);

  /* What is selected, and the lines from its schools to where their founders built */
  const selectedRegion = selection?.kind === "region" ? regionById.get(selection.id) : undefined;
  const selectedSchool = selection?.kind === "school" ? schoolBySlug.get(selection.id) : undefined;
  const sources = selectedSchool ? [selectedSchool] : selectedRegion ? view.schools.filter((s) => s.regionId === selectedRegion.id) : [];
  const arcs = sources.flatMap((school) =>
    school.flows.flatMap((flow) => {
      const to = view.hqs[flow.hq];
      const d = to && arcPath(school, to);
      return d ? [{ key: `${school.slug}-${flow.hq}`, d, founders: flow.founders }] : [];
    }),
  );
  const reached = new Set(sources.flatMap((school) => school.flows.map((flow) => flow.hq)));

  const pointOf = (event: React.PointerEvent) => {
    const box = frameRef.current!.getBoundingClientRect();
    const left = event.clientX - box.left;
    return { left, top: event.clientY - box.top, flip: left > box.width / 2 };
  };

  const hoveredRegion = hover?.kind === "region" ? regionById.get(hover.id) : undefined;
  const hoveredSchool = hover?.kind === "school" ? schoolBySlug.get(hover.id) : undefined;
  const hoveredShape = hover?.kind === "region" ? view.shapes.find((s) => s.id === hover.id) : undefined;

  const { k } = transform;

  return (
    <div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="inline-flex rounded-md border border-line p-0.5 text-sm" role="group" aria-label="Map">
          {views.map((v) => (
            <button
              key={v.key}
              type="button"
              aria-pressed={v.key === viewKey}
              onClick={() => switchView(v.key)}
              className={`rounded px-3 py-1.5 ${v.key === viewKey ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
            >
              {v.label}
            </button>
          ))}
        </div>
        <Picker
          label={`Color each ${view.noun} by`}
          value={colorKey}
          options={REGION_METRICS}
          onChange={(key) => setColorKey(key as RegionMetric["key"])}
        />
        <Picker
          label="Size each school by"
          value={sizeKey}
          options={SCHOOL_METRICS}
          onChange={(key) => setSizeKey(key as SchoolMetric["key"])}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-label={colorBy.label}>
          {scale.legend.map((bin) => (
            <li key={bin.color} className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm" style={{ background: bin.color }} />
              <span className="num">
                {colorBy.format(bin.low)}
                {bin.high !== bin.low ? ` to ${colorBy.format(bin.high)}` : ""}
              </span>
            </li>
          ))}
          {hasUnranked ? (
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm" style={{ background: UNRANKED }} />
              {colorBy.min === SHARE_MIN ? "Fewer than five founders" : "One founder"}, not ranked
            </li>
          ) : null}
        </ul>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full bg-ink" />
          School, sized by {lowerFirst(sizeBy.label)}
        </span>
        {sizeBy.unranked ? (
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full border border-ink bg-white" />
            {sizeBy.unranked}
          </span>
        ) : null}
        {sizeBy.key === "employees" ? (
          <span>Employees: Anthropic, OpenAI and Thinking Machines Lab</span>
        ) : null}
      </div>

      {colorBy.advanced || sizeBy.advanced ? (
        <p className="mt-2 max-w-3xl text-xs text-muted">
          <span className="text-ink">Advanced measure.</span> {colorBy.advanced ?? sizeBy.advanced}
        </p>
      ) : null}

      <div className="mt-3 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_17rem]">
      <div ref={frameRef} className="relative">
        <div className="overflow-hidden rounded-md border border-line bg-white">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${view.width} ${view.height}`}
            role="img"
            aria-label={`Map of ${view.label}: ${view.schools.length} schools, with each ${view.noun} colored by ${lowerFirst(colorBy.label)}. The table below holds the same figures.`}
            className={`block h-auto w-full select-none ${k > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
            style={{ touchAction: k > 1 ? "none" : "pan-y" }}
            onPointerDown={(event) => {
              drag.current = { active: true, moved: false, startX: event.clientX, startY: event.clientY, x: transform.x, y: transform.y };
            }}
            onPointerMove={(event) => {
              const d = drag.current;
              if (!d.active || !event.buttons) return;
              const dx = event.clientX - d.startX;
              const dy = event.clientY - d.startY;
              if (!d.moved && Math.hypot(dx, dy) < 4) return;
              d.moved = true;
              setHover(null);
              const unit = view.width / svgRef.current!.getBoundingClientRect().width;
              setTransform((t) => clamp({ k: t.k, x: d.x + dx * unit, y: d.y + dy * unit }));
            }}
            onPointerUp={() => (drag.current.active = false)}
            onPointerLeave={() => {
              drag.current.active = false;
              setHover(null);
            }}
            onDoubleClick={(event) => {
              const box = svgRef.current!.getBoundingClientRect();
              zoomBy(2, ((event.clientX - box.left) / box.width) * view.width, ((event.clientY - box.top) / box.height) * view.height);
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget && !drag.current.moved) setSelection(null);
            }}
          >
            <g transform={`translate(${transform.x},${transform.y}) scale(${k})`}>
              <g stroke="#ffffff" strokeWidth={0.75} strokeLinejoin="round">
                {view.shapes.map((shape) => {
                  const region = regionById.get(shape.id);
                  return (
                    <path
                      key={shape.id}
                      d={shape.d}
                      fill={fillOf(shape.id)}
                      vectorEffect="non-scaling-stroke"
                      className={region ? "cursor-pointer" : undefined}
                      onPointerMove={(event) => !drag.current.moved && setHover({ kind: "region", id: shape.id, ...pointOf(event) })}
                      onPointerLeave={() => setHover(null)}
                      onClick={() => {
                        if (drag.current.moved) return;
                        select(region ? { kind: "region", id: shape.id } : null);
                      }}
                    />
                  );
                })}
              </g>
              {[selectedRegion?.id, hover?.kind === "region" ? hover.id : undefined].map((id, i) => {
                const shape = id && view.shapes.find((s) => s.id === id);
                return shape ? (
                  <path
                    key={`${i}-${shape.id}`}
                    d={shape.d}
                    fill="none"
                    stroke={INK}
                    strokeWidth={i ? 1 : 1.75}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                ) : null;
              })}

              <g fill="none" stroke={INK} strokeOpacity={arcs.length > 12 ? 0.22 : 0.5} strokeLinecap="round" pointerEvents="none">
                {arcs.map((arc) => (
                  <path key={arc.key} d={arc.d} strokeWidth={Math.min(5, 0.75 + arc.founders * 0.45)} vectorEffect="non-scaling-stroke" />
                ))}
              </g>

              <g>
                {view.schools.map((school) => {
                  const r = radiusOf(school) / k;
                  const active = selectedSchool?.slug === school.slug || hoveredSchool?.slug === school.slug;
                  const dimmed = sources.length > 0 && !sources.includes(school);
                  return (
                    <g
                      key={school.slug}
                      className="cursor-pointer"
                      opacity={dimmed ? 0.3 : 1}
                      onPointerMove={(event) => !drag.current.moved && setHover({ kind: "school", id: school.slug, ...pointOf(event) })}
                      onPointerLeave={() => setHover(null)}
                      onClick={() => !drag.current.moved && select({ kind: "school", id: school.slug })}
                    >
                      <circle cx={school.x} cy={school.y} r={Math.max(r, 12 / k)} fill="transparent" />
                      <circle
                        cx={school.x}
                        cy={school.y}
                        r={r}
                        fill={sized(school) ? INK : "#ffffff"}
                        fillOpacity={sized(school) ? 0.88 : 1}
                        stroke={active ? INK : sized(school) ? "#ffffff" : INK}
                        strokeWidth={active ? 2.5 : sized(school) ? 1.5 : 1}
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  );
                })}
              </g>

              <g pointerEvents="none">
                {[...reached].map((name) => {
                  const hq = view.hqs[name];
                  const side = 7 / k;
                  return hq ? (
                    <rect
                      key={name}
                      x={hq.x - side / 2}
                      y={hq.y - side / 2}
                      width={side}
                      height={side}
                      transform={`rotate(45 ${hq.x} ${hq.y})`}
                      fill="#ffffff"
                      stroke={INK}
                      strokeWidth={1.5}
                      vectorEffect="non-scaling-stroke"
                    />
                  ) : null;
                })}
              </g>
            </g>
          </svg>
        </div>

        <div className="absolute bottom-3 left-3 flex overflow-hidden rounded-md border border-line bg-white text-sm">
          <button type="button" aria-label="Zoom in" className="h-8 w-8 hover:bg-wash" onClick={() => zoomBy(1.8)}>
            +
          </button>
          <button type="button" aria-label="Zoom out" className="h-8 w-8 border-l border-line hover:bg-wash" onClick={() => zoomBy(1 / 1.8)}>
            −
          </button>
          {k > 1 ? (
            <button type="button" className="h-8 border-l border-line px-2.5 hover:bg-wash" onClick={() => setTransform(HOME)}>
              Reset
            </button>
          ) : null}
        </div>

        {hover && (hoveredSchool || hoveredShape) ? (
          <div
            className="pointer-events-none absolute z-10 w-max max-w-64 rounded-md border border-line bg-white px-3 py-2 text-xs shadow-sm"
            style={{ left: hover.left, top: hover.top, transform: `translate(${hover.flip ? "calc(-100% - 12px)" : "12px"}, 12px)` }}
          >
            {hoveredSchool ? (
              <>
                <p className="font-medium">{hoveredSchool.name}</p>
                <Readout value={num(hoveredSchool.founders)} label={hoveredSchool.founders === 1 ? "founder" : "founders"} />
                {sizeBy.key !== "founders" && sizeBy.value(hoveredSchool) != null ? (
                  <Readout
                    value={sizeBy.format(sizeBy.value(hoveredSchool)!)}
                    label={sizeBy.short + (sized(hoveredSchool) ? "" : ", not ranked")}
                  />
                ) : null}
              </>
            ) : (
              <>
                <p className="font-medium">{hoveredRegion?.name ?? hoveredShape!.name}</p>
                {hoveredRegion ? (
                  <>
                    <Readout value={num(hoveredRegion.founders)} label="studied here" />
                    <Readout value={num(hoveredRegion.built)} label="built here" />
                    {colorBy.key !== "founders" && colorBy.value(hoveredRegion) != null ? (
                      <Readout
                        value={colorBy.format(colorBy.value(hoveredRegion)!)}
                        label={SHORT[colorBy.key] + (ranked(hoveredRegion) ? "" : ", not ranked")}
                      />
                    ) : null}
                  </>
                ) : (
                  <p className="text-muted">No founders in the ranking studied here</p>
                )}
              </>
            )}
          </div>
        ) : null}

      </div>

        {selectedRegion || selectedSchool ? (
          <aside className="rounded-md border border-line bg-white p-4 text-sm" aria-live="polite">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-medium leading-snug">{selectedSchool?.name ?? selectedRegion!.name}</h3>
              <button
                type="button"
                className="link shrink-0 text-xs text-muted"
                onClick={() => {
                  setSelection(null);
                  setTransform(HOME);
                }}
              >
                Close
              </button>
            </div>
            {selectedSchool ? (
              <>
                <dl className="mt-3 grid gap-1.5">
                  <Fact label="Founders" value={num(selectedSchool.founders)} />
                  <Fact label="Startups" value={num(selectedSchool.startups)} />
                  {selectedSchool.perStudents != null ? <Fact label="Per 10,000 students" value={rate(selectedSchool.perStudents)} /> : null}
                  {selectedSchool.perAlumni != null ? <Fact label="Per 100,000 alumni" value={rate(selectedSchool.perAlumni)} /> : null}
                  {selectedSchool.km != null ? <Fact label="Median distance to HQ" value={distance(selectedSchool.km)} /> : null}
                  {selectedSchool.employees != null ? <Fact label="Employees at three AI labs" value={num(selectedSchool.employees)} /> : null}
                </dl>
                <Flows flows={selectedSchool.flows} />
                <Advanced>
                  <dl className="grid gap-1.5">
                    <Fact label="Schools co-founded with" value={num(selectedSchool.reach)} />
                  </dl>
                  <Tally
                    title="Whose alumni its founders co-founded with"
                    rows={selectedSchool.partners.slice(0, ALSO_LISTED)}
                    more={selectedSchool.partners.length - ALSO_LISTED}
                    onPick={(slug) => schoolBySlug.has(slug) && select({ kind: "school", id: slug })}
                  />
                </Advanced>
                <p className="mt-3">
                  <Link className="link" href={`/schools/${selectedSchool.slug}`}>
                    Open school page
                  </Link>
                </p>
              </>
            ) : (
              <>
                <dl className="mt-3 grid gap-1.5">
                  <Fact label="Founders who studied here" value={num(selectedRegion!.founders)} />
                  <Fact label="Founders who built here" value={num(selectedRegion!.built)} />
                  <Fact label="Net flow" value={signed(selectedRegion!.net)} />
                  {selectedRegion!.stayed != null ? <Fact label="Built where they studied" value={pct(selectedRegion!.stayed, 0)} /> : null}
                  {selectedRegion!.bayArea != null ? <Fact label="Built in the Bay Area" value={pct(selectedRegion!.bayArea, 0)} /> : null}
                  {selectedRegion!.elsewhere != null ? <Fact label="Also studied elsewhere" value={pct(selectedRegion!.elsewhere, 0)} /> : null}
                  {selectedRegion!.perMillion != null ? <Fact label="Per million residents" value={rate(selectedRegion!.perMillion)} /> : null}
                  {selectedRegion!.km != null ? <Fact label="Median distance to HQ" value={distance(selectedRegion!.km)} /> : null}
                </dl>
                {selectedRegion!.schoolList.length ? (
                  <>
                    <h4 className="mb-1 mt-4 text-xs text-muted">Schools</h4>
                    <ul className="grid gap-1">
                      {selectedRegion!.schoolList.slice(0, LISTED).map((school) => {
                        const onMap = view.schools.find((s) => s.name === school.name);
                        return (
                          <li key={school.name} className="flex justify-between gap-3">
                            {onMap ? (
                              <button type="button" className="link text-left" onClick={() => select({ kind: "school", id: onMap.slug })}>
                                {school.name}
                              </button>
                            ) : (
                              school.name
                            )}
                            <span className="num">{school.founders}</span>
                          </li>
                        );
                      })}
                    </ul>
                    {selectedRegion!.schoolList.length > LISTED ? (
                      <p className="mt-1 text-xs text-muted">
                        and {selectedRegion!.schoolList.length - LISTED} more, each with{" "}
                        {selectedRegion!.schoolList[LISTED].founders === 1 ? "one founder" : `${selectedRegion!.schoolList[LISTED].founders} or fewer`}
                      </p>
                    ) : null}
                  </>
                ) : null}
                <Flows flows={selectedRegion!.flows} />
                <Tally
                  title="Where its founders also studied"
                  rows={selectedRegion!.alsoStudied.slice(0, ALSO_LISTED)}
                  more={selectedRegion!.alsoStudied.length - ALSO_LISTED}
                />
                {selectedRegion!.founders ? (
                  <Advanced>
                    <dl className="grid gap-1.5">
                      {selectedRegion!.topShare != null ? <Fact label="From its largest school" value={pct(selectedRegion!.topShare, 0)} /> : null}
                      <Fact label="Places co-founded with" value={num(selectedRegion!.reach)} />
                      <Fact label="Score-weighted founders" value={weight(selectedRegion!.weighted)} />
                      {selectedRegion!.meanScore != null ? <Fact label="Mean startup score" value={score(selectedRegion!.meanScore)} /> : null}
                    </dl>
                  </Advanced>
                ) : null}
              </>
            )}
          </aside>
        ) : (
          <aside className="rounded-md border border-line bg-white p-4 text-sm">
            <h3 className="font-medium leading-snug">{colorBy.label}</h3>
            <ol className="mt-3 grid gap-1">
              {leaders.map((region) => (
                <li key={region.id} className="flex justify-between gap-3">
                  <button type="button" className="link text-left" onClick={() => select({ kind: "region", id: region.id })}>
                    {region.name}
                  </button>
                  <span className="num">{colorBy.format(colorBy.value(region)!)}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-muted">
              {twoEnded
                ? `The ${LISTED / 2} largest gains and losses of ${rankedCount}`
                : rankedCount > leaders.length
                  ? `The top ${leaders.length} of ${rankedCount}`
                  : `All ${rankedCount} ranked`}
              . Select a{" "}
              {view.noun} or a school for its details.
            </p>
          </aside>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">
        Select a {view.noun} or a school to see where its founders built their startups. Drag to move; zoom with the
        buttons, a pinch, or Ctrl/⌘ and scroll.
      </p>

      <div className="mt-10">
        <div className="mb-4 flex items-center gap-3 text-xs text-muted">
          Columns
          <div className="inline-flex rounded-md border border-line p-0.5 text-sm" role="group" aria-label="Table columns">
            {COLUMN_SETS.map((set) => (
              <button
                key={set.key}
                type="button"
                aria-pressed={set.key === columnSet}
                onClick={() => setColumnSet(set.key)}
                className={`rounded px-3 py-1.5 ${set.key === columnSet ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
              >
                {set.label}
              </button>
            ))}
          </div>
        </div>
        <SortableTable
          key={`${view.key}-${columnSet}`}
          searchLabel={view.noun === "state" ? "Search states" : "Search countries"}
          linkKey="name"
          initialSort="founders"
          onSelect={(id) => select(selection?.kind === "region" && selection.id === id ? null : { kind: "region", id }, true)}
          selectedId={selectedRegion?.id}
          columns={[
            { key: "name", label: view.noun === "state" ? "State" : "Country" },
            { key: "founders", label: "Studied there", numeric: true },
            ...COLUMN_SETS.find((set) => set.key === columnSet)!.columns,
          ]}
          rows={view.regions.map((region) => ({
            id: region.id,
            values: {
              name: region.name,
              founders: region.founders,
              built: region.built,
              net: region.net,
              perMillion: region.perMillion,
              stayed: region.stayed,
              bayArea: region.bayArea,
              elsewhere: region.elsewhere,
              km: region.km,
              startups: region.startups,
              meanScore: region.meanScore,
              weighted: region.founders ? region.weighted : null,
              topShare: region.topShare,
              reach: region.founders ? region.reach : null,
            },
            text: {
              net: signed(region.net),
              ...(region.perMillion != null && { perMillion: rate(region.perMillion) }),
              ...(region.stayed != null && { stayed: pct(region.stayed, 0) }),
              ...(region.bayArea != null && { bayArea: pct(region.bayArea, 0) }),
              ...(region.elsewhere != null && { elsewhere: pct(region.elsewhere, 0) }),
              ...(region.km != null && { km: num(Math.round(region.km)) }),
              ...(region.meanScore != null && { meanScore: score(region.meanScore) }),
              ...(region.founders > 0 && { weighted: weight(region.weighted) }),
              ...(region.topShare != null && { topShare: pct(region.topShare, 0) }),
            },
          }))}
        />
      </div>
    </div>
  );
}

const SHORT: Record<RegionMetric["key"], string> = {
  founders: "studied here",
  perMillion: "per million residents",
  net: "net flow",
  stayed: "built where they studied",
  bayArea: "built in the Bay Area",
  topShare: "from its largest school",
  reach: "other places co-founded with",
  weighted: "score-weighted founders",
  elsewhere: "also studied elsewhere",
  km: "median, school to HQ",
};

/** Schools listed for a selected place before the rest are summarised. */
const LISTED = 8;
/** Other places of study listed for a selected place. */
const ALSO_LISTED = 5;

const THIN = { min: { founders: 2 }, singular: "place with one founder", plural: "places with one founder" };
const THIN_SHARE = {
  min: { founders: SHARE_MIN },
  singular: "place with fewer than five founders",
  plural: "places with fewer than five founders",
};
const THIN_MEAN = {
  min: { founders: 2, startups: 2 },
  singular: "place with one founder or one startup",
  plural: "places with one founder or one startup",
};

/** The noisier measures sit in their own set of columns, away from the main ones. */
type ColumnSet = "main" | "advanced";
type TableColumn = React.ComponentProps<typeof SortableTable>["columns"][number];
const COLUMN_SETS: { key: ColumnSet; label: string; columns: TableColumn[] }[] = [
  {
    key: "main",
    label: "Main",
    columns: [
      { key: "built", label: "Built there", numeric: true },
      { key: "net", label: "Net flow", numeric: true },
      { key: "perMillion", label: "Per million residents", numeric: true, hideOnMobile: true, hideBelow: THIN },
      { key: "stayed", label: "Stayed", numeric: true, hideOnMobile: true, hideBelow: THIN_SHARE },
      { key: "bayArea", label: "To Bay Area", numeric: true, hideOnMobile: true, hideBelow: THIN_SHARE },
      { key: "elsewhere", label: "Studied elsewhere", numeric: true, hideOnMobile: true, hideBelow: THIN_SHARE },
      { key: "km", label: "Median km to HQ", numeric: true, hideOnMobile: true, hideBelow: THIN },
    ],
  },
  {
    key: "advanced",
    label: "Advanced",
    columns: [
      { key: "topShare", label: "Largest school", numeric: true, hideBelow: THIN_SHARE },
      { key: "reach", label: "Co-founder reach", numeric: true },
      { key: "weighted", label: "Score-weighted founders", numeric: true, hideOnMobile: true },
      { key: "meanScore", label: "Mean score", numeric: true, hideOnMobile: true, hideBelow: THIN_MEAN },
    ],
  },
];

/** A curve between two points on the map, bowed upwards so overlapping routes stay apart. */
function arcPath(from: { x: number; y: number }, to: { x: number; y: number }) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.05) return null;
  const bend = 0.2 * (dx >= 0 ? 1 : -1);
  const cx = (from.x + to.x) / 2 + dy * bend;
  const cy = (from.y + to.y) / 2 - dx * bend;
  return `M${from.x},${from.y}Q${cx.toFixed(1)},${cy.toFixed(1)} ${to.x},${to.y}`;
}

function Picker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { key: string; label: string; advanced?: string }[];
  onChange: (key: string) => void;
}) {
  const main = options.filter((option) => !option.advanced);
  const advanced = options.filter((option) => option.advanced);
  return (
    <label className="grid min-w-0 max-w-full gap-1 text-xs text-muted">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full min-w-0 rounded-md border border-line bg-white px-2.5 text-sm text-ink hover:border-faint"
      >
        {main.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
        {advanced.length ? (
          <optgroup label="Advanced">
            {advanced.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </optgroup>
        ) : null}
      </select>
    </label>
  );
}

/** Noisier figures for a selected place or school, closed until asked for. */
function Advanced({ children }: { children: React.ReactNode }) {
  return (
    <details className="mt-4 border-t border-line pt-3">
      <summary className="cursor-pointer text-xs text-muted hover:text-ink">Advanced</summary>
      <div className="mt-2">{children}</div>
    </details>
  );
}

function Readout({ value, label }: { value: string; label: string }) {
  return (
    <p className="mt-0.5">
      <span className="num font-medium">{value}</span> <span className="text-muted">{label}</span>
    </p>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="num">{value}</dd>
    </div>
  );
}

function Flows({ flows }: { flows: Flow[] }) {
  return <Tally title="Where its founders built" rows={flows.map((flow) => ({ name: flow.hq, founders: flow.founders }))} />;
}

function Tally({
  title,
  rows,
  more = 0,
  onPick,
}: {
  title: string;
  rows: { name: string; founders: number; slug?: string | null }[];
  more?: number;
  onPick?: (slug: string) => void;
}) {
  if (!rows.length) return null;
  return (
    <>
      <h4 className="mb-1 mt-4 text-xs text-muted">{title}</h4>
      <ul className="grid gap-1">
        {rows.map((row) => (
          <li key={row.name} className="flex justify-between gap-3">
            {onPick && row.slug ? (
              <button type="button" className="link text-left" onClick={() => onPick(row.slug!)}>
                {row.name}
              </button>
            ) : (
              row.name
            )}
            <span className="num">{row.founders}</span>
          </li>
        ))}
      </ul>
      {more > 0 ? <p className="mt-1 text-xs text-muted">and {more} more</p> : null}
    </>
  );
}
