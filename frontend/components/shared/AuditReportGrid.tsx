import { ArrowDownToLine, Eye, FileText } from "lucide-react";
import TranslationText from "@/components/translation/TranslationText";
import type { PublicAuditReport } from "@/lib/public-collections";

export default function AuditReportGrid({ documents }: { documents: PublicAuditReport[] }) {
  const groups = [
    { type: "financial", title: "Annual audit reports", description: "Browse HRPF’s financial audit reports by reporting year, with the latest year first." },
    { type: "pcp-evaluation", title: "PCP performance evaluation", description: "Performance evaluation records are listed separately from the annual financial audits." },
  ] as const;
  return <div className="space-y-12">{groups.map(group => {
    const rows = documents.filter(item => item.reportType === group.type).sort((a, b) => b.year - a.year);
    if (!rows.length) return null;
    return <section key={group.type} aria-label={group.title}>
      <h2 className="font-serif text-2xl text-navy"><TranslationText>{group.title}</TranslationText></h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted"><TranslationText>{group.description}</TranslationText></p>
      <ul className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(document => {
          const pdf = document.format === "pdf";
          const years = document.startYear && document.startYear !== document.year ? `${document.startYear}–${document.year}` : String(document.year);
          return <li key={document.id} id={`document-${document.id}`} className="flex min-w-0 scroll-mt-28 flex-col rounded-xl border border-border bg-white p-6 shadow-sm sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
              <p className="text-4xl font-semibold tracking-tight text-navy">{years}</p>
              <FileText className="mt-1 shrink-0 text-teal-dark" size={26} aria-hidden="true" />
            </div>
            <h3 className="mt-5 break-words font-serif text-xl leading-snug text-navy"><TranslationText>{document.title}</TranslationText></h3>
            {document.coverageEnd && <p className="mt-3 text-sm text-muted">Year ended {new Date(document.coverageEnd).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</p>}
            {document.summary && <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-muted"><TranslationText>{document.summary}</TranslationText></p>}
            <p className="mt-4 text-xs font-semibold text-muted">{pdf ? "PDF" : "Word document (DOCX)"}{pdf && document.pages ? ` · ${document.pages} pages` : ""}{document.bytes ? ` · ${(document.bytes / 1024 / 1024).toFixed(1)} MB` : ""}</p>
            {document.releaseNote && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted"><TranslationText>{document.releaseNote}</TranslationText></p>}
            <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-6">
              {pdf && <a href={document.view || document.file} target="_blank" rel="noopener noreferrer" aria-label={`View ${document.title} (opens in a new tab)`} className="inline-flex min-h-11 items-center gap-2 rounded bg-navy px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"><Eye size={16} aria-hidden="true" /><TranslationText>View PDF</TranslationText></a>}
              <a href={document.download} aria-label={`Download ${document.title}`} className="inline-flex min-h-11 items-center gap-2 py-2.5 text-sm font-semibold text-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"><ArrowDownToLine size={16} aria-hidden="true" /><TranslationText>{pdf ? "Download" : "Download Word document"}</TranslationText></a>
            </div>
          </li>;
        })}
      </ul>
    </section>;
  })}</div>;
}
