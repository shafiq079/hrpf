"use client";

import { useEffect, useRef } from "react";
import AppImage from "@/components/shared/AppImage";

const base = "/videos/home-banner/v2";

/** Decorative background: no audio or controls, with a still fallback. */
export default function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean };
    }).connection;
    const updatePlayback = () => {
      if (motion.matches || connection?.saveData) {
        player.pause();
        player.removeAttribute("src");
        player.load();
      } else {
        player.src = `${base}/banner.mp4`;
        void player.play().catch(() => { /* Keep the poster if autoplay is blocked. */ });
      }
    };
    updatePlayback();
    motion.addEventListener("change", updatePlayback);
    return () => {
      motion.removeEventListener("change", updatePlayback);
      player.pause();
      player.removeAttribute("src");
      player.load();
    };
  }, []);

  return (
    <div className="relative h-[clamp(11rem,45vw,21rem)] lg:absolute lg:inset-y-0 lg:inset-e-0 lg:inset-s-1/2 lg:h-auto" aria-hidden="true">
        <AppImage
          src={`${base}/poster.webp`}
          alt=""
          fill
          priority
        sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
        <video
          ref={video}
          muted
          loop
          playsInline
          preload="none"
          poster={`${base}/poster.webp`}
          width={400}
          height={220}
          tabIndex={-1}
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => {
            video.current?.removeAttribute("src");
            video.current?.load();
          }}
        />
      <div className="hrpf-home-overlay absolute inset-0" />
      </div>
  );
}
