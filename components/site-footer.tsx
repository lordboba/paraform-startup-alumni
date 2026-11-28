import { PARAFORM_URL, UPDATED, WORKBOOK } from "@/lib/data";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-8 gap-y-2 px-5 py-6 text-sm text-muted sm:px-8">
        <span>Updated {UPDATED}</span>
        <span className="flex gap-5">
          <a className="link" href={PARAFORM_URL} target="_blank" rel="noopener noreferrer">
            Paraform ranking
          </a>
          <a className="link" href={WORKBOOK} download>
            Download workbook
          </a>
        </span>
      </div>
    </footer>
  );
}
