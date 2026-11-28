"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type Column = { key: string; label: string; numeric?: boolean; hideOnMobile?: boolean };
export type Row = {
  id: string;
  href: string;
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
}: {
  columns: Column[];
  rows: Row[];
  linkKey: string;
  initialSort: string;
  initialDirection?: "asc" | "desc";
  searchLabel: string;
}) {
  const [sort, setSort] = useState({ key: initialSort, direction: initialDirection });
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = fold(query.trim());
    const sign = sort.direction === "asc" ? 1 : -1;
    return rows
      .filter((row) => !q || fold(String(row.values[linkKey])).includes(q))
      .sort((a, b) => {
        const x = a.values[sort.key];
        const y = b.values[sort.key];
        if (x == null || y == null) return Number(x == null) - Number(y == null);
        const order = typeof x === "string" ? x.localeCompare(String(y)) : x - (y as number);
        return order * sign || String(a.values[linkKey]).localeCompare(String(b.values[linkKey]));
      });
  }, [rows, query, sort, linkKey]);

  const toggle = (column: Column) =>
    setSort((current) =>
      current.key === column.key
        ? { key: column.key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key: column.key, direction: column.numeric ? "desc" : "asc" },
    );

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
              <tr key={row.id} className="border-b border-line transition-colors hover:bg-wash">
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
                      {column.key === linkKey ? (
                        <Link href={row.href} className="font-medium hover:underline hover:underline-offset-4">
                          {text}
                        </Link>
                      ) : (
                        text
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
