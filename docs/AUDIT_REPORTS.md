# Audit reports

Audit Reports is a separate document collection. It does not change existing progress reports or certificates.

- Public page: `/about/audit-reports`, linked immediately after Progress Reports in About Us, and in the footer.
- Administration: `/admin/documents` → **Audit reports**. Administrators and editors can add, edit, preview, publish, withdraw and delete records using the existing document workflow.
- Annual financial audits display the report year, latest first. For multi-year records, supply an optional starting year and use Report year as the ending year.
- Choose **PCP performance evaluation** to show the evaluation in its own section. The supplied evaluation covers 2021–2023. Its contents label it a Draft Performance Evaluation Report; preserve that distinction in the public copy notes.
- PDF files have separate View PDF and Download actions. Original DOCX files download as Word documents rather than opening in a PDF viewer. Both formats accept up to 10 MiB.

## Storage and publication

Cloudinary stores authenticated raw files under the configured namespace's `audit` folder, without conversion. MongoDB stores the AuditReport record, Asset checksum, binding and publication state. Public links stream through the API and recheck publication on every request. Editing returns the record to draft; withdrawal and deletion immediately revoke its public file URLs. Publication requires the existing review checkbox and current version.

The original progress reports and certificates were imported by `seed:documents`. That importer is unchanged and does not import the new audits. Add future audit records through Admin → Documents → Audit reports; no seed command is required.

The initial collection consists of six annual PDF audits (2021–2026) and the original PCP evaluation DOCX. The owner requested publication of the supplied files unchanged. They are uploaded through the same administrator API rather than bundled into the frontend or committed to the repository. Verify downloaded bytes against each source checksum after upload.

## Validation

Backend integration tests cover private staging, PDF/DOCX type validation and exact bytes, collection isolation, authorization, review, optimistic versions, year sorting before pagination, Word attachment headers, editing, withdrawal and deletion. Frontend checks cover yearly cards, the separate PCP section and Word action. Existing progress-report and certificate checks remain in the regression suite.
