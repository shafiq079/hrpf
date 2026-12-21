"use client";
import TranslationText from "@/components/translation/TranslationText";
import Script from "next/script";
import { useCallback, useEffect, useRef } from "react";
type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}
export default function ComplaintVerification({
  onToken,
  onError,
  purpose = "complaint",
  theme = "auto",
}: {
  onToken: (token: string) => void;
  onError: (message: string) => void;
  purpose?: "complaint" | "contact" | "newsletter" | "membership_registration";
  theme?: "auto" | "light" | "dark";
}) {
  const element = useRef<HTMLDivElement>(null),
    widget = useRef<string | null>(null);
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const mount = useCallback(() => {
    if (
      !sitekey ||
      !element.current ||
      !window.turnstile ||
      widget.current !== null
    )
      return;
    widget.current = window.turnstile.render(element.current, {
      sitekey,
      action: purpose,
      theme,
      size: purpose === "newsletter" ? "flexible" : "normal",
      callback: onToken,
      "expired-callback": () => onToken(""),
      "error-callback": () => {
        onToken("");
        onError(
          "Security verification could not load. Refresh the verification and try again.",
        );
      },
    });
  }, [sitekey, onToken, onError, purpose, theme]);
  useEffect(() => {
    mount();
    return () => {
      if (widget.current !== null) window.turnstile?.remove(widget.current);
      widget.current = null;
    };
  }, [mount]);
  if (!sitekey)
    return (
      <p role="status" className={`text-sm ${theme === "dark" ? "text-white/80" : "text-muted"}`}>
        <TranslationText>{purpose === "membership_registration" ? "Online membership submission is temporarily unavailable. Please contact HRPF." : purpose === "newsletter" ? "Newsletter signup is temporarily unavailable. Please contact HRPF." : purpose === "contact" ? "Online message submission is temporarily unavailable. Please use the email or phone details on this page." : "Online complaint submission is temporarily unavailable. Please use the contact details on our Contact page."}</TranslationText></p>
    );
  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={mount}
        onError={() =>
          onError("Security verification could not load. Try again later.")
        }
      />
      <div ref={element} translate="no" className="notranslate" role="group" aria-label="Security verification" />
    </>
  );
}
