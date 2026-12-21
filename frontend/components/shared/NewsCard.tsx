import TranslationText from "@/components/translation/TranslationText";
import Link from "@/components/translation/TranslationLink";
import { ArrowRight } from "lucide-react";
import type { NewsArticle } from "@/data/news";
import AppImage from "./AppImage";
import { formatDate } from "@/lib/format";

interface NewsCardProps {
  article: NewsArticle;
  dateLabel?: string;
}

/** Editorial article card for the Latest News section. */
export default function NewsCard({ article, dateLabel }: NewsCardProps) {
  const { category, title, summary, image, imageAlt, href, date, readingTime } =
    article;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-white transition-shadow duration-200 hover:shadow-[0_8px_24px_-14px_rgba(8,47,67,0.28)]">
      <div className="relative aspect-[16/10] overflow-hidden">
        <AppImage
          src={image}
          alt={imageAlt}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex flex-1 flex-col border-t border-border p-4 sm:p-6">
        <p className="eyebrow"><TranslationText>{category}</TranslationText></p>
        <h3 className="mt-2 text-[19px] leading-snug font-semibold wrap-anywhere">
          <Link
            href={href}
            className="transition-colors hover:text-teal-dark focus-visible:text-teal-dark"
          >
            <TranslationText>{title}</TranslationText>
          </Link>
        </h3>
        <p className="mt-2 flex-1 text-[15px] leading-relaxed text-muted">
          <TranslationText>{summary}</TranslationText>
        </p>
        <p className="mt-4 text-xs text-muted">
          {dateLabel ? (
            <span><TranslationText>{dateLabel}</TranslationText></span>
          ) : (
            <time dateTime={date}><TranslationText>{formatDate(date)}</TranslationText></time>
          )}
          <span aria-hidden="true"> <TranslationText>· </TranslationText></span>
          <TranslationText>{readingTime}</TranslationText>
        </p>
        <Link
          href={href}
          className="group/link mt-3 inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-teal-dark underline-offset-4 transition-colors hover:text-navy hover:underline"
          aria-label={`Read the story: ${title}`}
        >
          <TranslationText>Read Story
          </TranslationText><ArrowRight
            className="h-4 w-4 transition-transform duration-150 group-hover/link:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}
