import Link from "next/link";
import { hasSchoolPage, schoolSlug } from "@/lib/data";
import { hostname } from "@/lib/format";

export function PageHeader({
  kicker,
  title,
  children,
}: {
  kicker?: React.ReactNode;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="pb-8 pt-12 sm:pt-16">
      {kicker ? <p className="mb-3 text-sm text-muted">{kicker}</p> : null}
      <h1 className="max-w-3xl text-3xl font-medium leading-tight tracking-tight sm:text-4xl">{title}</h1>
      {children ? <div className="mt-3 max-w-2xl text-muted">{children}</div> : null}
    </div>
  );
}

export function Section({
  title,
  note,
  action,
  children,
}: {
  title: string;
  note?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-line py-10">
      <div className="mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 className="text-lg font-medium tracking-tight">{title}</h2>
          {action ? <div className="text-sm">{action}</div> : null}
        </div>
        {note ? <p className="mt-1.5 max-w-2xl text-sm text-muted">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function SourceLink({ href, children }: { href: string; children?: React.ReactNode }) {
  if (!/^https?:\/\//.test(href)) return <>{children ?? href}</>;
  return (
    <a className="link" href={href} target="_blank" rel="noopener noreferrer">
      {children ?? hostname(href)}
    </a>
  );
}

/** Links to the school page when the school has founders; plain text otherwise. */
export function SchoolLink({ name }: { name: string }) {
  if (!hasSchoolPage(name)) return <>{name}</>;
  return (
    <Link className="link" href={`/schools/${schoolSlug(name)}`}>
      {name}
    </Link>
  );
}

export function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div>
      <dd className="num text-2xl sm:text-3xl">{value}</dd>
      <dt className="mt-1 text-sm text-muted">{label}</dt>
    </div>
  );
}

export function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-line text-left text-muted">
            {head.map((label, i) => (
              <th key={label} scope="col" className={`py-2 pr-4 font-normal ${i ? "" : "w-2/5"}`}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-line align-top">
              {row.map((cell, c) => (
                <td key={c} className="py-2.5 pr-4">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
