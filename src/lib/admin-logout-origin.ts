export function isAllowedAdminLogoutOrigin(
  requestUrl: string,
  originHeader: string | null,
  secFetchSite: string | null,
  hostHeader: string | null,
  forwardedHost: string | null,
  forwardedProto: string | null = null
): boolean {
  if (
    secFetchSite
    && secFetchSite !== "same-origin"
    && secFetchSite !== "same-site"
    && secFetchSite !== "none"
  ) {
    return false;
  }

  if (!originHeader || originHeader !== originHeader.trim()) return false;
  if (!/^https?:\/\/[^/?#]+$/i.test(originHeader)) return false;

  try {
    const originUrl = new URL(originHeader);
    if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") return false;
    if (originUrl.username || originUrl.password || originUrl.pathname !== "/") return false;

    const requestUrlObject = new URL(requestUrl);
    if (requestUrlObject.protocol !== "http:" && requestUrlObject.protocol !== "https:") return false;

    let expectedProtocol = requestUrlObject.protocol;
    if (forwardedProto !== null) {
      if (!/^[a-z]+$/i.test(forwardedProto) || forwardedProto.includes(",")) return false;
      const normalizedForwardedProto = forwardedProto.trim().toLowerCase();
      if (normalizedForwardedProto !== "http" && normalizedForwardedProto !== "https") return false;
      expectedProtocol = `${normalizedForwardedProto}:`;
    }

    const normalizeHost = (value: string): { hostname: string; port: string } | null => {
      const host = value.trim();
      if (
        !host
        || host !== value
        || host.includes(",")
        || /[\s\/@?#]/.test(host)
      ) return null;

      const parsed = new URL(`${expectedProtocol}//${host}`);
      if (!parsed.hostname || parsed.username || parsed.password || parsed.pathname !== "/") return null;

      const hostname = parsed.hostname.toLowerCase();
      const isIpv6 = hostname.startsWith("[") && hostname.endsWith("]");
      if (!isIpv6) {
        if (
          hostname.length > 253
          || hostname.startsWith(".")
          || hostname.endsWith(".")
          || hostname.includes("..")
          || !/^[a-z0-9.-]+$/i.test(hostname)
        ) return null;
      }

      return {
        hostname,
        port: parsed.port,
      };
    };

    if (hostHeader !== null) {
      if (!normalizeHost(hostHeader)) return false;
    }

    if (forwardedHost !== null && hostHeader !== null) {
      const normalizedForwardedHost = normalizeHost(forwardedHost);
      const normalizedHost = normalizeHost(hostHeader);
      if (
        !normalizedForwardedHost
        || !normalizedHost
        || normalizedForwardedHost.hostname !== normalizedHost.hostname
        || normalizedForwardedHost.port !== normalizedHost.port
      ) return false;
    }

    let expectedHost: { hostname: string; port: string } | null = null;
    if (forwardedHost !== null) {
      if (forwardedHost.includes(",")) return false;
      expectedHost = normalizeHost(forwardedHost);
    } else if (hostHeader !== null) {
      expectedHost = normalizeHost(hostHeader);
    } else {
      expectedHost = normalizeHost(requestUrlObject.host);
    }
    if (!expectedHost) return false;

    const defaultPort = expectedProtocol === "https:" ? "443" : "80";
    const originPort = originUrl.port || defaultPort;
    const expectedPort = expectedHost.port || defaultPort;

    return originUrl.protocol === expectedProtocol
      && originUrl.hostname.toLowerCase() === expectedHost.hostname
      && originPort === expectedPort;
  } catch {
    return false;
  }
}
