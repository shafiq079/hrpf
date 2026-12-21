import home from "@/data/homepage.json";
import source from "@/data/about-source.json";
import Link from "@/components/translation/TranslationLink";
import TranslationText from "@/components/translation/TranslationText";
import { ArrowRight } from "lucide-react";
import Container from "@/components/shared/Container";
import AppImage from "@/components/shared/AppImage";
import Reveal from "@/components/shared/Reveal";

/** Two-column "Who we are" preview with an overlapping quote strip. */
export default function AboutPreview() {
  return (
    <section className="bg-off-white py-16 sm:py-20 lg:py-24">
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Image + overlapping quote */}
          <Reveal className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg border border-border shadow-[0_16px_40px_-24px_rgba(8,47,67,0.4)]">
              <AppImage
                src="/images/hrpf/home-about.webp"
                alt="HRPF representatives in a meeting at an office table."
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="h-full w-full object-cover"
              />
            </div>
            <blockquote className="mt-4 rounded-md bg-teal-dark px-5 py-4 text-white lg:absolute lg:-bottom-6 lg:left-6 lg:right-12 lg:mt-0 lg:shadow-lg">
              <p className="font-serif text-[15px] italic leading-snug sm:text-base">
                &ldquo;Human Rights for All, Justice with Dignity.&rdquo;
              </p>
            </blockquote>
          </Reveal>

          {/* Content */}
          <Reveal delay={0.1}>
            <div className="lg:pl-2">
              <p className="eyebrow">Who We Are</p>
              <h2 className="mt-3 text-[28px] leading-tight sm:text-[34px] lg:text-[40px]">
                {home.aboutTitle}
              </h2>
              <p className="mt-5 text-[15px] leading-relaxed text-muted sm:text-base">
                {home.aboutParagraphs[0]}
              </p>
              <p className="mt-4 text-[15px] leading-relaxed text-muted sm:text-base">
                {home.aboutParagraphs[1]}
              </p>
              <dl className="mt-6 space-y-5 border-s-2 border-teal ps-4 sm:ps-5">
                <div>
                  <dt className="text-lg font-semibold text-navy"><TranslationText>{source.pages.mission.title}</TranslationText></dt>
                  <dd className="mt-2 break-words text-start text-[15px] leading-relaxed text-text sm:text-base"><TranslationText>{source.pages.mission.tagline}</TranslationText></dd>
                </div>
                <div>
                  <dt className="text-lg font-semibold text-navy"><TranslationText>{source.pages.vision.title}</TranslationText></dt>
                  <dd className="mt-2 break-words text-start text-[15px] leading-relaxed text-text sm:text-base"><TranslationText>{source.pages.vision.blocks[0].text}</TranslationText></dd>
                </div>
              </dl>
              <Link
                href="/about/mission-and-vision"
                className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-dark transition-colors hover:text-navy"
              >
                <TranslationText>Read our mission and vision</TranslationText>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
