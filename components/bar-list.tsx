import Link from "next/link";

export type Bar = { label: string; href?: string; value: number; display: string };

/** Horizontal bars for a single measure. Values are always printed, so no axis is needed. */
export function BarList({ bars, max }: { bars: Bar[]; max?: number }) {
  const top = max ?? Math.max(...bars.map((b) => b.value));
  return (
    <ol className="grid gap-2.5">
      {bars.map((bar) => (
        <li key={bar.label} className="grid grid-cols-[9rem_1fr_3.5rem] items-center gap-3 text-sm sm:grid-cols-[11rem_1fr_3.5rem]">
          {bar.href ? (
            <Link href={bar.href} className="truncate hover:underline hover:underline-offset-4">
              {bar.label}
            </Link>
          ) : (
            <span className="truncate">{bar.label}</span>
          )}
          <span className="h-2 rounded-sm bg-wash">
            <span className="block h-2 rounded-sm bg-ink" style={{ width: `${(bar.value / top) * 100}%` }} />
          </span>
          <span className="num text-right">{bar.display}</span>
        </li>
      ))}
    </ol>
  );
}
