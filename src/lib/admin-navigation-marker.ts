export interface AdminInternalNavigationMarker {
  sourceRoute: string;
  destinationRoute: string;
  expiresAt: number;
}

export function normalizeAdminRoute(href: string, base: string): string {
  const url = new URL(href, base);
  return `${url.pathname}${url.search}`;
}

export function createAdminNavigationMarker(
  sourceHref: string,
  destinationHref: string,
  now = Date.now(),
  ttlMs = 10_000
): AdminInternalNavigationMarker | null {
  const sourceRoute = normalizeAdminRoute(sourceHref, sourceHref);
  const destinationRoute = normalizeAdminRoute(destinationHref, sourceHref);
  if (sourceRoute === destinationRoute) return null;
  return {
    sourceRoute,
    destinationRoute,
    expiresAt: now + ttlMs,
  };
}

export function parseAdminNavigationMarker(
  rawMarker: string
): AdminInternalNavigationMarker | null {
  try {
    const marker = JSON.parse(rawMarker) as Partial<AdminInternalNavigationMarker>;
    if (
      typeof marker.sourceRoute !== "string"
      || typeof marker.destinationRoute !== "string"
      || !Number.isSafeInteger(marker.expiresAt)
    ) {
      return null;
    }
    return marker as AdminInternalNavigationMarker;
  } catch {
    return null;
  }
}

export function shouldClearAdminNavigationMarker(
  marker: AdminInternalNavigationMarker,
  currentRoute: string,
  now = Date.now()
): boolean {
  return marker.destinationRoute === currentRoute || now >= marker.expiresAt;
}
