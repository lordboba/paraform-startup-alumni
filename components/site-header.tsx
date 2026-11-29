"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/founders", label: "Founders" },
  { href: "/schools", label: "Schools" },
  { href: "/map", label: "Map" },
  { href: "/startups", label: "Startups" },
  { href: "/methodology", label: "Methodology" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-4 sm:px-8">
        <Link href="/" className="font-medium tracking-tight">
          Startup Alumni Atlas
        </Link>
        <nav className="flex gap-5 text-sm" aria-label="Primary">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={active ? "text-ink" : "text-muted transition-colors hover:text-ink"}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
