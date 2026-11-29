"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type Column = {
  key: string;
  label: string;
  numeric?: boolean;
  hideOnMobile?: boolean;
  /**
   * While the table is sorted by this column, hide rows where any listed value is below its minimum:
   * the rows where this column rests on too small a sample to rank. Readers can show them again.
   */
  hideBelow?: { min: Record<string, number>; singular: string; plural: string };
};
export type Row = {
  id: string;
  /** Where the row's name links to. Leave out when the table selects rows instead. */
  href?: string;
  /** Raw values used for sorting and search. */
  values: Record<string, number | string | null>;
  /** Display strings; falls back to the raw value. */
  text?: Record<string, string>;
};

const fold = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function SortableTable({
  columns,
  rows,
  linkKey,
  initialSort,
  initialDirection = "desc",
  searchLabel,
  onSelect,
  selectedId,
}: {
  columns: Column[];
  rows: Row[];
  linkKey: string;
  initialSort: string;
  initialDirection?: "asc" | "desc";
  searchLabel: string;
  /** Turns each row's name into a button that selects the row. */
  onSelect?: (id: string) => void;
  selectedId?: string | null;
}) {
  const [sort, setSort] = useState({ key: initialSort, direction: initialDirection });
  const [query, setQuery] = useState("");
  const [showThin, setShowThin] = useState(false);

  const rule = columns.find((column) => column.key === sort.key)?.hideBelow;

  const { visible, thin } = useMemo(() => {
    const q = fold(query.trim());
    const sign = sort.direction === "asc" ? 1 : -1;
    const matched = rows.filter((row) => !q || fold(String(row.values[linkKey])).includes(q));
    const isThin = (row: Row) =>
      rule != null && Object.entries(rule.min).some(([key, min]) => ((row.values[key] as number | null) ?? 0) < min);
    const thin = matched.filter(isThin).length;
    const visible = (showThin ? matched : matched.filter((row) => !isThin(row)))
      .sort((a, b) => {
        const x = a.values[sort.key];
        const y = b.values[sort.key];
        if (x == null || y == null) return Number(x == null) - Number(y == null);
        const order = typeof x === "string" ? x.localeCompare(String(y)) : x - (y as number);
        return order * sign || String(a.values[linkKey]).localeCompare(String(b.values[linkKey]));
      });
    return { visible, thin };
  }, [rows, query, sort, linkKey, rule, showThin]);

  const toggle = (column: Column) => {
    setShowThin(false);
    setSort((current) =>
      current.key === column.key
        ? { key: column.key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key: column.key, direction: column.numeric ? "desc" : "asc" },
    );
  };

  return (
    <div>
      <div className="mb-4 flex items-center gap-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchLabel}
          aria-label={searchLabel}
          className="h-10 w-full rounded-md border border-line px-3 text-sm placeholder:text-faint hover:border-faint sm:max-w-xs"
        />
        <p className="ml-auto whitespace-nowrap text-sm text-muted" aria-live="polite">
          <span className="num">{visible.length}</span> of <span className="num">{rows.length}</span>
        </p>
      </div>
      {rule && thin ? (
        <p className="mb-3 text-sm text-muted" aria-live="polite">
          {showThin ? "Showing" : "Hiding"} <span className="num">{thin}</span> {thin === 1 ? rule.singular : rule.plural}
          , too small a sample to rank by this column.{" "}
          <button type="button" className="link" onClick={() => setShowThin((shown) => !shown)}>
            {showThin ? "Hide" : "Show"}
          </button>
        </p>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-y border-line">
              {columns.map((column) => {
                const active = sort.key === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                    className={`whitespace-nowrap py-0 font-normal ${column.numeric ? "text-right" : "text-left"} ${
                      column.hideOnMobile ? "hidden md:table-cell" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggle(column)}
                      className={`inline-flex items-center gap-1 py-2.5 ${column.numeric ? "pl-4" : "pr-4"} ${
                        active ? "text-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      {column.label}
                      <span aria-hidden="true" className={`text-[10px] ${active ? "" : "invisible"}`}>
                        {sort.direction === "asc" ? "▲" : "▼"}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr
                key={row.id}
                className={`border-b border-line transition-colors hover:bg-wash ${row.id === selectedId ? "bg-wash" : ""}`}
              >
                {columns.map((column) => {
                  const raw = row.values[column.key];
                  const text = row.text?.[column.key] ?? (raw == null ? "–" : String(raw));
                  return (
                    <td
                      key={column.key}
                      className={`py-2.5 ${column.numeric ? "num pl-4 text-right" : "pr-4"} ${
                        raw == null ? "text-faint" : ""
                      } ${column.hideOnMobile ? "hidden md:table-cell" : ""}`}
                    >
                      {column.key !== linkKey ? (
                        text
                      ) : onSelect ? (
                        <button
                          type="button"
                          aria-pressed={row.id === selectedId}
                          onClick={() => onSelect(row.id)}
                          className="text-left font-medium hover:underline hover:underline-offset-4"
                        >
                          {text}
                        </button>
                      ) : row.href ? (
                        <Link href={row.href} className="font-medium hover:underline hover:underline-offset-4">
                          {text}
                        </Link>
                      ) : (
                        <span className="font-medium">{text}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            {!visible.length ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-muted">
                  No matches.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
