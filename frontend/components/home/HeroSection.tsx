import home from "@/data/homepage.json";
import { AlertTriangle, ArrowRight } from "lucide-react";
import Container from "@/components/shared/Container";
import PrimaryButton from "@/components/shared/PrimaryButton";
import HeroVideo from "@/components/home/HeroVideo";
import TranslationText from "@/components/translation/TranslationText";

/** Home introduction with a solid reading area and the original hero footage. */
export default function HeroSection() {
  return (
    <section className="relative isolate border-b-4 border-teal bg-navy">
      <HeroVideo />

      <Container className="relative pb-10 pt-3 sm:pb-14 lg:py-24 xl:py-28">
        <div className="max-w-2xl lg:w-1/2 lg:pe-10">
          <h1
            className="text-balance wrap-anywhere font-serif text-[clamp(2rem,7vw,3.5rem)] font-semibold leading-[1.1] text-white lg:text-[clamp(3rem,4.6vw,4.5rem)]"
          >
            <TranslationText>Human Rights Protection Foundation Pakistan</TranslationText>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-soft-gray sm:text-[17px]">
            {home.hero}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <PrimaryButton
              href="/our-work"
              variant="light"
              size="lg"
              icon={ArrowRight}
              className="focus-visible:outline-white"
            >
              Explore Our Work
            </PrimaryButton>
            <PrimaryButton
              href="/file-a-complaint"
              variant="red"
              size="lg"
              icon={AlertTriangle}
              iconPosition="left"
              className="focus-visible:outline-white"
            >
              Report a Violation
            </PrimaryButton>
          </div>
        </div>
      </Container>
    </section>
  );
}
