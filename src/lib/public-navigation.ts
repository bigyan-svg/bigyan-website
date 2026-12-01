export function normalizePublicPathname(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  const withLeadingSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return withLeadingSlash.length > 1
    ? withLeadingSlash.replace(/\/+$/, "")
    : "/";
}

export function isSamePublicPage(
  currentPathname: string,
  destinationHref: string
): boolean {
  try {
    const destination = new URL(destinationHref, "https://public.local");
    if (destination.origin !== "https://public.local") return false;
    if (destination.hash) return false;
    return normalizePublicPathname(currentPathname)
      === normalizePublicPathname(destination.pathname);
  } catch {
    return false;
  }
}

export function handlePublicSamePageNavigation(
  event: MouseEvent<HTMLAnchorElement>,
  currentPathname: string,
  destinationHref: string
): void {
  if (
    event.defaultPrevented
    || event.button !== 0
    || event.metaKey
    || event.ctrlKey
    || event.shiftKey
    || event.altKey
    || event.currentTarget.target === "_blank"
  ) return;

  if (!isSamePublicPage(currentPathname, destinationHref)) return;

  event.preventDefault();
  try {
    sessionStorage.setItem(
      PUBLIC_SAME_PAGE_RELOAD_KEY,
      createPublicSamePageReloadMarker()
    );
  } catch {
    // The reload can still proceed when sessionStorage is unavailable.
  }
  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  window.location.reload();
}

export function initializePublicSamePageReload(): () => void {
  if (typeof window === "undefined") return () => undefined;

  let rawMarker: string | null = null;
  try {
    rawMarker = sessionStorage.getItem(PUBLIC_SAME_PAGE_RELOAD_KEY);
  } catch {
    rawMarker = null;
  }

  if (!consumePublicSamePageReloadMarker(rawMarker)) {
    try {
      sessionStorage.removeItem(PUBLIC_SAME_PAGE_RELOAD_KEY);
    } catch {
      // Marker cleanup is best-effort.
    }
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "auto";
    }
    return () => undefined;
  }

  try {
    sessionStorage.removeItem(PUBLIC_SAME_PAGE_RELOAD_KEY);
  } catch {
    // The reload reset can proceed even when sessionStorage is unavailable.
  }

  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }

  const resetToTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  };

  resetToTop();
  const firstFrame = window.requestAnimationFrame(resetToTop);
  const secondFrame = window.requestAnimationFrame(() => {
    window.requestAnimationFrame(resetToTop);
  });

  const restoreScrollBehavior = window.setTimeout(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "auto";
    }
  }, 250);

  window.addEventListener("load", resetToTop, { once: true });

  return () => {
    window.cancelAnimationFrame(firstFrame);
    window.cancelAnimationFrame(secondFrame);
    window.clearTimeout(restoreScrollBehavior);
    window.removeEventListener("load", resetToTop);
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "auto";
    }
  };
}
import type { MouseEvent } from "react";

export const PUBLIC_SAME_PAGE_RELOAD_KEY = "public_same_page_reload";
export const PUBLIC_SAME_PAGE_RELOAD_TTL_MS = 10_000;

export function createPublicSamePageReloadMarker(
  now = Date.now(),
  ttlMs = PUBLIC_SAME_PAGE_RELOAD_TTL_MS
): string {
  return JSON.stringify({ expiresAt: now + ttlMs });
}

export function consumePublicSamePageReloadMarker(
  rawMarker: string | null,
  now = Date.now()
): boolean {
  if (!rawMarker) return false;
  try {
    const marker = JSON.parse(rawMarker) as { expiresAt?: number };
    return typeof marker.expiresAt === "number"
      && now < marker.expiresAt;
  } catch {
    return false;
  }
}

