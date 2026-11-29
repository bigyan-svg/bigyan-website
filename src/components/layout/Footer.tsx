"use client";

import { useEffect, useState, type ComponentType } from "react";
import Link from "next/link";
import { ArrowUp, Download, Eye, Lock } from "lucide-react";
import {
  GitHubIcon,
  LinkedInIcon,
} from "@/components/ui/BrandIcons";
import { PROFILE } from "@/lib/profile";
import { usePathname } from "next/navigation";
import { handlePublicSamePageNavigation } from "@/lib/public-navigation";

interface NavItem {
  readonly label: string;
  readonly href: string;
}

interface ExternalProfile {
  readonly label: string;
  readonly href: string;
  readonly icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

export interface FooterProps {
  /** Toggle visibility of the "Open to Roles" badge */
  openToRoles?: boolean;
  /** Toggle visibility of the Admin Portal link */
  showAdminLink?: boolean;
  /** Target URL or anchor for the CV button */
  cvHref?: string;
}

const NAVIGATION_LINKS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about" },
  { label: "Projects", href: "/projects" },
  { label: "Skills", href: "/skills" },
  { label: "Experience", href: "/experience" },
  { label: "Education", href: "/education" },
  { label: "CV", href: "/cv" },
  { label: "Technical Blog", href: "/blog" },
  { label: "Contact", href: "/contact" },
];

const EXTERNAL_PROFILES: readonly ExternalProfile[] = [
  { label: "GitHub", href: PROFILE.github, icon: GitHubIcon },
  { label: "LinkedIn", href: PROFILE.linkedin, icon: LinkedInIcon },
];

export function Footer({
  openToRoles = true,
  showAdminLink = true,
  cvHref = "/cv/download",
}: FooterProps = {}) {
  const pathname = usePathname();
  const [currentYear, setCurrentYear] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCurrentYear(new Date().getFullYear());
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const handleBackToTop = () => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <footer className="relative mt-28 border-t border-slate-200/80 bg-linear-to-b from-white/70 to-slate-50/95 backdrop-blur-xl">
      {/* Subtle Top Cyan Specular Highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-sky-400/50 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: Brand Identity & Quick CV Access */}
          <div className="lg:col-span-5">
            <Link
              href="/"
              onClick={(event) =>
                handlePublicSamePageNavigation(event, pathname, "/")
              }
              className="group inline-flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600"
            >
              <span
                aria-hidden="true"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200/90 bg-linear-to-br from-sky-50 via-white to-cyan-50 text-xs font-extrabold tracking-wider text-sky-700 shadow-2xs transition group-hover:border-sky-400 group-hover:shadow-sm"
              >
                BS
              </span>
              <div>
                <span className="block text-base font-bold tracking-tight text-slate-950">
                  Bigyan Sanjyal
                </span>
                <span className="block text-xs font-medium text-slate-500">
                  Computer Engineering Student
                </span>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600">
              {PROFILE.summary}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={cvHref}
                download
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-sky-600/20 transition hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Download CV</span>
              </Link>
              <Link
                href="/cv"
                onClick={(event) =>
                  handlePublicSamePageNavigation(event, pathname, "/cv")
                }
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-sky-300 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                <span>View CV</span>
              </Link>

              {openToRoles && (
                <span className="inline-flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-xs font-medium text-emerald-800">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]"
                  />
                  <span>Seeking Internship</span>
                </span>
              )}
            </div>
          </div>

          {/* Column 2: Portfolio Sitemap */}
          <nav
            aria-labelledby="footer-sitemap-heading"
            className="lg:col-span-4"
          >
            <h2
              id="footer-sitemap-heading"
              className="text-xs font-bold tracking-widest text-slate-900 uppercase"
            >
              Sitemap
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm font-medium text-slate-600">
              {NAVIGATION_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={(event) =>
                      handlePublicSamePageNavigation(event, pathname, item.href)
                    }
                    className="inline-block rounded-md transition-colors hover:text-sky-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Column 3: Profiles, System Access & Back to Top */}
          <div className="flex flex-col justify-between lg:col-span-3 lg:items-end">
            <div className="w-full lg:text-right">
              <h2
                id="footer-networks-heading"
                className="text-xs font-bold tracking-widest text-slate-900 uppercase"
              >
                Digital Networks
              </h2>

              <nav aria-labelledby="footer-networks-heading" className="mt-4">
                <ul className="flex flex-wrap items-center gap-2.5 lg:justify-end">
                  {EXTERNAL_PROFILES.map(({ label, href, icon: Icon }) => (
                    <li key={label}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${label} (opens in a new tab)`}
                        title={label}
                        className="group inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-white text-slate-600 shadow-2xs transition hover:border-sky-300 hover:text-sky-600 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 motion-safe:hover:-translate-y-0.5"
                      >
                        <Icon
                          aria-hidden={true}
                          className="h-4 w-4 transition-transform motion-safe:group-hover:scale-105"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              {showAdminLink && (
                <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500 lg:justify-end">
                  <Link
                    href="/admin/login"
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 rounded-md transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
                  >
                    <Lock
                      aria-hidden="true"
                      className="h-3.5 w-3.5 text-slate-400"
                    />
                    <span>Admin Portal</span>
                  </Link>
                </div>
              )}
            </div>

            <div className="mt-8 lg:mt-6">
              <button
                type="button"
                onClick={handleBackToTop}
                className="group inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-sky-300 hover:text-sky-700 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 motion-safe:hover:-translate-y-0.5"
              >
                <span>Back to Top</span>
                <ArrowUp
                  aria-hidden="true"
                  className="h-3.5 w-3.5 transition-transform motion-safe:group-hover:-translate-y-0.5"
                />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Stack Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            &copy;{" "}
            <span>{currentYear}</span>{" "}
            Bigyan Sanjyal. All rights reserved.
          </p>
          <p className="font-medium text-slate-600">
            Built with Next.js, TypeScript &amp; Tailwind CSS
          </p>
        </div>
      </div>
    </footer>
  );
}