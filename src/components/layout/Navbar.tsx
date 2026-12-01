"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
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

function subscribeToPortalTarget() {
  return () => {};
}

function getPortalTarget() {
  return typeof document === "undefined" ? null : document.body;
}

function getServerPortalTarget() {
  return null;
}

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
  const [drawerTop, setDrawerTop] = useState(0);
  const headerRef = useRef<HTMLElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusOnClose = useRef(true);
  const portalTarget = useSyncExternalStore(
    subscribeToPortalTarget,
    getPortalTarget,
    getServerPortalTarget
  );

  useEffect(() => {
    return initializePublicSamePageReload();
  }, []);

  useEffect(() => {
    restoreFocusOnClose.current = false;
    queueMicrotask(() => setMobileOpen(false));
  }, [pathname]);

  // Keep keyboard focus in the modal drawer while it is open.
  useEffect(() => {
    if (!mobileOpen) return;

    const toggleButton = toggleRef.current;
    closeButtonRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const drawer = drawerRef.current;
      if (!drawer) return;

      const focusableElements = drawer.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements.item(0);
      const lastElement = focusableElements.item(focusableElements.length - 1);

      if (!firstElement || !lastElement) {
        event.preventDefault();
      } else if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus({ preventScroll: true });
      }
    };

    const handleBackgroundScroll = (event: Event) => {
      const drawer = drawerRef.current;
      const target = event.target;
      if (!drawer || !(target instanceof Element) || !drawer.contains(target)) {
        event.preventDefault();
        return;
      }

      const scrollArea = target.closest("[data-drawer-scroll]");
      if (
        !scrollArea ||
        !drawer.contains(scrollArea) ||
        scrollArea.scrollHeight <= scrollArea.clientHeight
      ) {
        event.preventDefault();
      }
    };

    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const handleResize = () => {
      setDrawerTop(headerRef.current?.getBoundingClientRect().bottom ?? 0);
    };
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setMobileOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("wheel", handleBackgroundScroll, {
      capture: true,
      passive: false,
    });
    document.addEventListener("touchmove", handleBackgroundScroll, {
      capture: true,
      passive: false,
    });
    window.addEventListener("resize", handleResize);
    mediaQuery.addEventListener("change", handleMediaChange);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("wheel", handleBackgroundScroll, true);
      document.removeEventListener("touchmove", handleBackgroundScroll, true);
      window.removeEventListener("resize", handleResize);
      mediaQuery.removeEventListener("change", handleMediaChange);
      if (restoreFocusOnClose.current) {
        toggleButton?.focus({ preventScroll: true });
      }
      restoreFocusOnClose.current = true;
    };
  }, [mobileOpen]);

  const closeMobileMenu = (restoreFocus = true) => {
    restoreFocusOnClose.current = restoreFocus;
    setMobileOpen(false);
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl"
    >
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
            inert={mobileOpen}
            onClick={(event) => {
              closeMobileMenu(false);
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
            ref={toggleRef}
            type="button"
            onClick={() => {
              if (mobileOpen) {
                closeMobileMenu();
              } else {
                restoreFocusOnClose.current = true;
                setDrawerTop(
                  headerRef.current?.getBoundingClientRect().bottom ?? 0
                );
                setMobileOpen(true);
              }
            }}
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

        {/* Mobile Navigation Drawer */}
        {portalTarget &&
          createPortal(
            <div
              style={{ top: drawerTop }}
              className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] lg:hidden"
            >
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                aria-label="Close navigation menu"
                onClick={() => closeMobileMenu()}
                className={`pointer-events-auto absolute inset-0 bg-slate-950/55 backdrop-blur-[2px] transition-opacity duration-300 ease-out motion-reduce:transition-none ${
                  mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
              />

              <div
                ref={drawerRef}
                id={MOBILE_DRAWER_ID}
                role="dialog"
                aria-label="Primary navigation"
                aria-modal={mobileOpen ? true : undefined}
                aria-hidden={!mobileOpen}
                inert={!mobileOpen}
                style={{ top: drawerTop }}
                className={`pointer-events-auto fixed right-0 bottom-0 z-[70] flex w-[min(85vw,380px)] max-w-full flex-col border-l border-sky-100 bg-[#f7fbff] text-[#101b42] shadow-[-24px_0_70px_-28px_rgba(16,27,66,0.45)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  mobileOpen ? "translate-x-0" : "translate-x-full"
                }`}
              >
                <div className="flex items-center justify-between border-b border-sky-100 px-5 py-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1264F5]">
                      Navigation
                    </p>
                    <p className="mt-1 text-lg font-bold tracking-tight text-[#101b42]">
                      Explore the site
                    </p>
                  </div>
                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={() => closeMobileMenu()}
                    aria-label="Close navigation menu"
                    style={{
                      borderColor: "#dbeafe",
                      backgroundColor: "#ffffff",
                      color: "#101b42",
                    }}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm transition hover:border-[#1264F5] hover:text-[#1264F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1264F5]"
                  >
                    <X aria-hidden="true" className="h-5 w-5" />
                  </button>
                </div>

                <nav
                  aria-label="Mobile primary navigation"
                  data-drawer-scroll
                  className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5"
                >
                  <ul className="flex flex-col gap-1.5">
                    {NAV_LINKS.map((link) => {
                      const isActive = isActiveRoute(pathname, link.href);

                      return (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            onClick={(event) => {
                              closeMobileMenu(false);
                              handlePublicSamePageNavigation(
                                event,
                                pathname,
                                link.href
                              );
                            }}
                            aria-current={isActive ? "page" : undefined}
                            className={`flex min-h-12 items-center justify-between rounded-xl px-4 py-3 text-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1264F5] ${
                              isActive
                                ? "bg-[#e9f1ff] font-semibold text-[#1264F5] shadow-[inset_3px_0_0_#1264F5]"
                                : "font-medium text-[#33415f] hover:bg-white hover:text-[#1264F5]"
                            }`}
                          >
                            {link.label}
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-[#1264F5]"
                              />
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <div className="border-t border-sky-100 bg-white/70 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
                  <div className="mb-4">
                    <ThemeToggle />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/cv"
                      onClick={(event) => {
                        closeMobileMenu(false);
                        handlePublicSamePageNavigation(event, pathname, "/cv");
                      }}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-sky-100 bg-white px-3 py-2.5 text-sm font-semibold text-[#101b42] transition hover:border-[#1264F5] hover:text-[#1264F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1264F5]"
                    >
                      <span>View CV</span>
                      <Eye aria-hidden="true" className="h-4 w-4" />
                    </Link>
                    <Link
                      href={cvHref}
                      download
                      onClick={() => closeMobileMenu(false)}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1264F5] px-3 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-[#0f55d8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1264F5]"
                    >
                      <span>Download CV</span>
                      <Download aria-hidden="true" className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>,
            portalTarget
          )}
      </nav>
    </header>
  );
}