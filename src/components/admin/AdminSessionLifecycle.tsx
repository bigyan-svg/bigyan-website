"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  createAdminNavigationMarker,
  parseAdminNavigationMarker,
  shouldClearAdminNavigationMarker,
} from "@/lib/admin-navigation-marker";

export const ADMIN_INTERNAL_NAVIGATION_KEY = "portfolio_admin_internal_navigation";

export function clearAdminInternalNavigation() {
  try {
    sessionStorage.removeItem(ADMIN_INTERNAL_NAVIGATION_KEY);
  } catch {
    // Marker cleanup must not block navigation or tab-close logout.
  }
}

export function markAdminInternalNavigation(destinationHref?: string) {
  try {
    const marker = createAdminNavigationMarker(
      window.location.href,
      destinationHref ?? window.location.href
    );
    if (!marker) {
      clearAdminInternalNavigation();
      return;
    }
    sessionStorage.setItem(ADMIN_INTERNAL_NAVIGATION_KEY, JSON.stringify(marker));
    window.setTimeout(() => {
      try {
        const rawMarker = sessionStorage.getItem(ADMIN_INTERNAL_NAVIGATION_KEY);
        if (!rawMarker) return;
        const marker = parseAdminNavigationMarker(rawMarker);
        if (marker && Date.now() >= marker.expiresAt) {
          clearAdminInternalNavigation();
        }
      } catch {
        clearAdminInternalNavigation();
      }
    }, 10_000);
  } catch {
    clearAdminInternalNavigation();
  }
}

export default function AdminSessionLifecycle() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();

  useEffect(() => {
    const search = searchKey;
    const currentRoute = `${pathname}${search ? `?${search}` : ""}`;
    try {
      const rawMarker = sessionStorage.getItem(ADMIN_INTERNAL_NAVIGATION_KEY);
      if (!rawMarker) return;
      const marker = parseAdminNavigationMarker(rawMarker);
      if (marker && shouldClearAdminNavigationMarker(marker, currentRoute)) {
        clearAdminInternalNavigation();
      }
    } catch {
      clearAdminInternalNavigation();
    }
  }, [pathname, searchKey]);

  useEffect(() => {
    let lastActivitySentAt = 0;
    let inactivityTimer: number | undefined;
    const isLoginPage = pathname === "/admin/login" || pathname.startsWith("/admin/login/");

    if (isLoginPage) {
      return;
    }

    function scheduleInactivityRedirect() {
      if (inactivityTimer !== undefined) window.clearTimeout(inactivityTimer);
      inactivityTimer = window.setTimeout(() => {
        window.location.replace("/admin/login?reason=inactive");
      }, 15 * 60 * 1000);
    }

    scheduleInactivityRedirect();

    function sendActivity() {
      scheduleInactivityRedirect();
      const now = Date.now();
      if (now - lastActivitySentAt < 60_000) return;
      lastActivitySentAt = now;
      void fetch("/api/admin/activity", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
      }).then((response) => {
        if (!isLoginPage && response.status === 401) {
          window.location.replace("/admin/login?reason=inactive");
        }
      }).catch(() => undefined);
    }

    document.addEventListener("pointerdown", sendActivity, { passive: true });
    document.addEventListener("keydown", sendActivity);
    document.addEventListener("touchstart", sendActivity, { passive: true });
    document.addEventListener("scroll", sendActivity, { passive: true });

    return () => {
      if (inactivityTimer !== undefined) window.clearTimeout(inactivityTimer);
      document.removeEventListener("pointerdown", sendActivity);
      document.removeEventListener("keydown", sendActivity);
      document.removeEventListener("touchstart", sendActivity);
      document.removeEventListener("scroll", sendActivity);
    };
  }, [pathname]);

  return null;
}
