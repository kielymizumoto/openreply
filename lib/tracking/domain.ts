/** The branded host serves redirects only, including before link generation is enabled. */
export const BRANDED_TRACKING_HOST = "go.kielymizumoto.com";

export function isTrackingHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  const configuredUrl = process.env.TRACKING_BASE_URL;
  return host === BRANDED_TRACKING_HOST ||
    (!!configuredUrl && host === new URL(configuredUrl).hostname.toLowerCase());
}

export function isTrackingRequest(request: Request): boolean {
  // Next's internal request URL can use localhost; Host identifies the public domain.
  const host = request.headers.get("host") ?? new URL(request.url).host;
  return isTrackingHost(new URL(`https://${host}`).hostname);
}

export function trackingNotFound() {
  return new Response("Not found", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
