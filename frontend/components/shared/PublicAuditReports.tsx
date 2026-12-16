import { FileText } from "lucide-react";
import { readPublicCollection, type PublicAuditReport } from "@/lib/public-collections";
import AuditReportGrid from "./AuditReportGrid";
import EmptyState from "./EmptyState";
import CollectionPagination from "./CollectionPagination";

export default async function PublicAuditReports({ page = 1 }: { page?: number }) {
  const result = await readPublicCollection<PublicAuditReport>("audit-reports", page);
  return <>
    {result.data.length ? <AuditReportGrid documents={result.data} /> : <EmptyState icon={FileText} title={result.status === "unavailable" ? "Audit reports temporarily unavailable" : "No published audit reports yet"} description={result.status === "unavailable" ? "Please try again later." : "Reports will appear here after they are approved and published."} />}
    <CollectionPagination path="/about/audit-reports" page={page} pages={result.pages} />
  </>;
}
