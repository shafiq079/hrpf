import PageRetryButton from "@/components/shared/PageRetryButton";
import { Tv } from "lucide-react";
import { createMetadata } from "@/lib/seo";
import { collectionPage, readPublicCollection, type PublicInterview } from "@/lib/public-collections";
import Container from "@/components/shared/Container";
import PageHero from "@/components/shared/PageHero";
import EmptyState from "@/components/shared/EmptyState";
import CollectionPagination from "@/components/shared/CollectionPagination";
import InterviewGrid from "@/components/gallery/InterviewGrid";
export const dynamic = "force-dynamic";
export const metadata = createMetadata({
  title: "TV Interviews",
  description: "Watch published television interviews and conversations about HRPF’s advocacy.",
  path: "/gallery/tv-interviews"
});
export default async function TVInterviewsPage({
  searchParams
}: {
  searchParams: Promise<{
    page?: string | string[];
    q?: string;
  }>;
}) {
  const params = await searchParams,
    page = collectionPage(params.page),
    q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const result = await readPublicCollection<PublicInterview>("interviews", page, "tv-interviews", 12, "en", q);
  return <main id="main-content" className="flex-1"><PageHero heroImage="microphone" eyebrow="GALLERY" title="TV Interviews" description="Television conversations about human rights and the Foundation’s work." breadcrumbs={[{
      label: "Gallery",
      href: "/gallery"
    }, {
      label: "TV Interviews"
    }]} /><section className="bg-off-white py-12 sm:py-16"><Container>
    <form action="/gallery/tv-interviews" className="mb-8 flex max-w-lg flex-wrap items-center gap-2 border border-border bg-white p-3 sm:p-4">
      <label className="min-w-0 flex-1 basis-32">
        <span className="sr-only">Search interviews</span>
        <input translate="no" name="q" defaultValue={q} maxLength={80} placeholder="Search interviews…" className="min-h-11 w-full border border-control-border bg-white px-3 py-2 text-base placeholder:text-muted" />
      </label>
      <button className="min-h-11 bg-teal-dark px-4 py-2 text-sm font-semibold text-white hover:bg-navy">Search</button>
    </form>
    {result.data.length ? <InterviewGrid items={result.data} /> : <EmptyState icon={Tv} title={result.status === "unavailable" ? "Interviews temporarily unavailable" : q ? "No matching interviews" : "Interview recordings are not available here yet"} description={result.status === "unavailable" ? "Please try again later." : "You can visit HRPF Pakistan’s YouTube channel for available videos."} action={<a href="https://youtube.com/@hrpfpakistan" target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-teal-dark">Visit HRPF on YouTube <span className="sr-only">(opens in a new tab)</span></a>} />}
    {result.status === "unavailable" && <PageRetryButton />}
    <CollectionPagination path="/gallery/tv-interviews" page={page} pages={result.pages} query={q ? {
          q
        } : {}} />
  </Container></section></main>;
}
