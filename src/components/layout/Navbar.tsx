"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Eye, Menu, X } from "lucide-react";
import { PROFILE } from "@/lib/profile";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import {
  handlePublicSamePageNavigation,
  initializePublicSamePageReload,
} from "@/lib/public-navigation";

interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface NavbarProps {
  /** Toggle visibility of the top availability banner */
  showAvailabilityBar?: boolean;
  /** Primary availability message shown on the left of the status bar */
  availabilityText?: string;
  /** Compact status badge shown on the right of the status bar */
  statusBadge?: string;
  /** Target URL or anchor for the CV button */
  cvHref?: string;
}

const NAV_LINKS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Skills", href: "/skills" },
  { label: "Experience", href: "/experience" },
  { label: "Education", href: "/education" },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

const MOBILE_DRAWER_ID = "mobile-primary-navigation";

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar({
  showAvailabilityBar = true,
  availabilityText = PROFILE.availability,
  statusBadge = "5th Semester · NCIT",
  cvHref = "/cv/download",
}: NavbarProps = {}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  useEffect(() => {
    return initializePublicSamePageReload();
  }, []);

  // Close drawer automatically on any route change (including browser back/forward)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (mobileOpen) {
      setMobileOpen(false);
    }
  }

  // Close drawer on Escape key or when resizing into the desktop breakpoint
  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };

    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMobileOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    mediaQuery.addEventListener("change", handleMediaChange);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      mediaQuery.removeEventListener("change", handleMediaChange);
    };
  }, [mobileOpen]);

  const closeMobileMenu = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      {/* Live Availability Status Bar */}
      {showAvailabilityBar && (
        <div className="border-b border-slate-200/70 bg-slate-50/90 px-4 py-1.5 text-xs">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 font-medium text-slate-600">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]"
              />
              <span className="truncate">{availabilityText}</span>
            </div>
            <span className="hidden shrink-0 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 sm:inline-flex">
              {statusBadge}
            </span>
          </div>
        </div>
      )}

      {/* Main Navigation Bar */}
      <nav aria-label="Primary Navigation">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link
            href="/"
            onClick={(event) => {
              closeMobileMenu();
              handlePublicSamePageNavigation(event, pathname, "/");
            }}
            className="group inline-flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-[linear-gradient(135deg,#3867ff,#8b5cf6)] text-xs font-extrabold tracking-wider text-white shadow-[0_8px_20px_-10px_rgba(56,103,255,0.8)] transition group-hover:border-violet-300"
            >
              BS
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Bigyan Sanjyal
            </span>
          </Link>

          {/* Desktop Links */}
          <ul className="hidden items-center gap-4 lg:flex xl:gap-7">
            {NAV_LINKS.map((link) => {
              const isActive = isActiveRoute(pathname, link.href);

              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={(event) =>
                      handlePublicSamePageNavigation(event, pathname, link.href)
                    }
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-md text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 ${
                      isActive
                        ? "font-semibold text-indigo-600"
                        : "font-medium text-slate-600 hover:text-violet-700"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Download CV CTA */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            <ThemeToggle compact />
            <Link
              href="/cv"
              onClick={(event) =>
                handlePublicSamePageNavigation(event, pathname, "/cv")
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-sky-300 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <span>View CV</span>
              <Eye aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={cvHref}
              download
              className="inline-flex items-center gap-2 rounded-xl bg-[linear-gradient(135deg,#3867ff,#6366f1_55%,#8b5cf6)] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-violet-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
            >
              <span>Download CV</span>
              <Download aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls={MOBILE_DRAWER_ID}
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 shadow-2xs transition hover:border-sky-300 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 lg:hidden"
          >
            {mobileOpen ? (
              <X aria-hidden="true" className="h-5 w-5" />
            ) : (
              <Menu aria-hidden="true" className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div
            id={MOBILE_DRAWER_ID}
            className="max-h-[calc(100dvh-5rem)] overflow-y-auto border-t border-slate-200/80 bg-white/95 px-4 py-4 backdrop-blur-xl lg:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = isActiveRoute(pathname, link.href);

                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={(event) => {
                        closeMobileMenu();
                        handlePublicSamePageNavigation(event, pathname, link.href);
                      }}
                      aria-current={isActive ? "page" : undefined}
                      className={`block rounded-lg px-3 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                        isActive
                          ? "bg-[linear-gradient(135deg,rgba(56,103,255,0.12),rgba(139,92,246,0.10)] font-semibold text-indigo-700"
                          : "font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 border-t border-slate-200/80 pt-3">
              <div className="mb-3">
                <ThemeToggle />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/cv"
                  onClick={(event) => {
                    closeMobileMenu();
                    handlePublicSamePageNavigation(event, pathname, "/cv");
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                >
                  <span>View CV</span>
                  <Eye aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link
                  href={cvHref}
                  download
                  onClick={closeMobileMenu}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#3867ff,#6366f1_55%,#8b5cf6)] px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
                >
                  <span>Download CV</span>
                  <Download aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}