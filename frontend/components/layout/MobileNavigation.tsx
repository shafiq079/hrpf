"use client";
import TranslationText from "@/components/translation/TranslationText";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import Link from "@/components/translation/TranslationLink";
import { AlertTriangle, ChevronDown, X } from "lucide-react";
import { mainNavigation } from "@/data/navigation";
import PrimaryButton from "@/components/shared/PrimaryButton";
import BrandLogo from "@/components/shared/BrandLogo";

interface MobileNavigationProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Accessible slide-in mobile navigation drawer.
 * Locks body scroll while open and closes on Escape.
 */
export default function MobileNavigation({
  open,
  onClose,
}: MobileNavigationProps) {
  const pathname = usePathname();
  const current = (href: string) => pathname === href ? "page" : pathname.startsWith(`${href}/`) ? "location" : undefined;
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  // Prevent background scrolling and support Escape-to-close while open.
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab") {
        const controls = dialogRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
        const first = controls?.[0];
        const last = controls?.[controls.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className={`xl:hidden ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-50 bg-navy/50 transition-opacity duration-200 ${
          open ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        id="mobile-navigation"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        className={`fixed end-0 top-0 z-50 flex h-full w-[min(84vw,340px)] flex-col bg-off-white shadow-xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <BrandLogo size={44} />
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-11 w-11 items-center justify-center rounded-md border border-border text-navy transition-colors hover:bg-navy/5"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-4">
          <ul className="flex flex-col">
            {mainNavigation.map((item) =>
              item.children ? (
                <li key={item.label} className="border-b border-border/70">
                  <div className="flex items-center justify-between">
                    <Link
                      href={item.href}
                      aria-current={current(item.href)}
                      onClick={onClose}
                      className="flex-1 py-3 text-base font-medium text-text transition-colors hover:text-teal-dark aria-[current=page]:text-teal-dark aria-[current=location]:text-teal-dark"
                    >
                      <TranslationText>{item.label}</TranslationText>
                    </Link>
                    <button
                      type="button"
                      aria-label={`Toggle ${item.label} submenu`}
                      aria-expanded={expanded === item.label}
                      aria-controls={`mobile-${item.label.replaceAll(" ", "-")}`}
                      onClick={() =>
                        setExpanded(expanded === item.label ? null : item.label)
                      }
                      className="flex min-h-11 min-w-11 items-center justify-center p-2 text-muted"
                    >
                      <ChevronDown
                        className={`h-5 w-5 transition-transform duration-150 ${
                          expanded === item.label ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                  {expanded === item.label && (
                    <ul id={`mobile-${item.label.replaceAll(" ", "-")}`} className="pb-2 ps-3">
                      {item.children.map((child) => (
                        <li key={`${child.label}-${child.href}`}>
                          <Link
                            href={child.href}
                            aria-current={current(child.href)}
                            onClick={onClose}
                            className="flex min-h-11 items-center py-2 text-sm text-muted transition-colors hover:text-teal-dark aria-[current=page]:text-teal-dark aria-[current=page]:underline"
                          >
                            <TranslationText>{child.label}</TranslationText>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ) : (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={current(item.href)}
                    onClick={onClose}
                    className="block border-b border-border/70 py-3 text-base font-medium text-text transition-colors hover:text-teal-dark aria-[current=page]:text-teal-dark"
                  >
                    <TranslationText>{item.label}</TranslationText>
                  </Link>
                </li>
              )
            )}
          </ul>
        </nav>

        <div className="flex flex-col gap-3 border-t border-border px-5 py-5">
          <PrimaryButton
            href="/file-a-complaint"
            variant="red"
            icon={AlertTriangle}
            iconPosition="left"
            fullWidth
          >
            <TranslationText>File a Complaint
          </TranslationText></PrimaryButton>
          <PrimaryButton href="/donate" variant="gold" fullWidth>
            <TranslationText>Donate
          </TranslationText></PrimaryButton>
        </div>
      </div>
    </div>,
    document.body,
  );
}
