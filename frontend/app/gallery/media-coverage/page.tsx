import PageRetryButton from "@/components/shared/PageRetryButton";
import { Camera } from "lucide-react";
import Link from "@/components/translation/TranslationLink";
import { createMetadata } from "@/lib/seo";
import { collectionPage, readPublicCollection, type PublicGalleryImage, type PublicInterview } from "@/lib/public-collections";
import Container from "@/components/shared/Container";
import PageHero from "@/components/shared/PageHero";
import EmptyState from "@/components/shared/EmptyState";
import CollectionPagination from "@/components/shared/CollectionPagination";
import InterviewGrid from "@/components/gallery/InterviewGrid";
import MediaGrid from "@/components/gallery/MediaGrid";
export const dynamic = "force-dynamic";
export const metadata = createMetadata({
  title: "Media Coverage",
  description: "Explore HRPF’s published press archive, photographs and video coverage.",
  path: "/gallery/media-coverage"
});
export default async function MediaCoveragePage({
  searchParams
}: {
  searchParams: Promise<{
    page?: string | string[];
    q?: string;
    category?: string;
  }>;
}) {
  const params = await searchParams,
    page = collectionPage(params.page),
    category = params.category === "videos" ? "videos" : params.category === "in-action" ? "in-action" : "media-coverage",
    q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const videos = category === "videos";
  const result = videos ? await readPublicCollection<PublicInterview>("interviews", page, "media-coverage", 12, "en", q) : await readPublicCollection<PublicGalleryImage>("gallery", page, category as "media-coverage" | "in-action", 12, "en", q);
  return <main id="main-content" className="flex-1"><PageHero heroImage="camera" eyebrow="GALLERY" title="Media Coverage" description="Explore our press archive, photographs and video coverage of the Foundation’s work." breadcrumbs={[{
      label: "Gallery",
      href: "/gallery"
    }, {
      label: "Media Coverage"
    }]} /><section className="bg-off-white py-12 sm:py-16"><Container>
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-border bg-white p-3 sm:p-4">
      <nav aria-label="Gallery collections" className="flex flex-wrap gap-1">
        {[["media-coverage", "Press coverage"], ["in-action", "HRPF photographs"], ["videos", "Videos"]].map(([value, label]) => (
          <Link key={value} href={`/gallery/media-coverage?category=${value}`} aria-current={category === value ? "page" : undefined}
            className={`inline-flex min-h-11 items-center border-b-2 px-3 py-2 text-sm font-semibold ${category === value ? "border-teal bg-navy text-white" : "border-transparent text-navy hover:bg-soft-gray"}`}>
            {label}
          </Link>
        ))}
      </nav>
      <form className="flex w-full min-w-0 max-w-lg flex-wrap items-center gap-2" action="/gallery/media-coverage">
        <input translate="no" type="hidden" name="category" value={category} />
        <label className="min-w-0 flex-1 basis-32">
          <span className="sr-only">Search media titles</span>
          <input translate="no" name="q" defaultValue={q} maxLength={80} placeholder="Search the archive…" className="min-h-11 w-full border border-control-border bg-white px-3 py-2 text-base placeholder:text-muted" />
        </label>
        <button className="min-h-11 bg-teal-dark px-4 py-2 text-sm font-semibold text-white hover:bg-navy">Search</button>
        {q && <Link href={`/gallery/media-coverage?category=${category}`} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-teal-dark underline">Clear</Link>}
      </form>
    </div>
    {result.data.length ? videos ? <InterviewGrid items={result.data as PublicInterview[]} /> : <MediaGrid items={result.data as PublicGalleryImage[]} /> : <EmptyState icon={Camera} title={result.status === "unavailable" ? "Media coverage temporarily unavailable" : q ? "No matching media" : "No published media coverage yet"} description={result.status === "unavailable" ? "Please try again later." : q ? "Try another title or browse the other collection." : "Reviewed media will appear here once they are published."} />}
    {result.status === "unavailable" && <PageRetryButton />}
    <CollectionPagination path="/gallery/media-coverage" page={page} pages={result.pages} query={{
          category,
          ...(q ? {
            q
          } : {})
        }} />
  </Container></section></main>;
}
