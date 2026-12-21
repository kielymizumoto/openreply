import { afterEach, describe, expect, it, vi } from "vitest";
import {
  calculateCtr,
  normalizeTopKeywords,
  summarizeDmStatuses,
} from "../lib/tracking/analytics";
import {
  buildTrackedUrl,
  getTrackingBaseUrl,
  extractFirstUrl,
  renderMessageWithTracking,
  replaceUrlWithTrackedPlaceholder,
} from "../lib/tracking/message";

afterEach(() => vi.unstubAllEnvs());

describe("tracked link messages", () => {
  it("uses the branded origin for new URLs without changing stored slugs", () => {
    vi.stubEnv("TRACKING_BASE_URL", "https://go.kielymizumoto.com/");
    expect(buildTrackedUrl("existing123")).toBe("https://go.kielymizumoto.com/r/existing123");
    expect(buildTrackedUrl("existing123", "https://preview.example.com")).toBe("https://preview.example.com/r/existing123");
    expect(renderMessageWithTracking({ message: "Get {link}", trackedLinks: [{slug: "existing123", destinationUrl: "https://example.com"}] })).toBe("Get https://go.kielymizumoto.com/r/existing123");
  });

  it("keeps the dashboard origin for unconfigured deployments", () => {
    vi.stubEnv("TRACKING_BASE_URL", undefined);
    vi.stubEnv("NEXTAUTH_URL", "https://other-instance.example.com");
    expect(buildTrackedUrl("existing123")).toBe("https://other-instance.example.com/r/existing123");
  });
  it("uses the original production domain while branded links are under investigation", () => {
    vi.stubEnv("TRACKING_BASE_URL", undefined);
    vi.stubEnv("NEXTAUTH_URL", "https://openreply.kielymizumoto.com/");
    expect(getTrackingBaseUrl()).toBe("https://openreply.kielymizumoto.com");
    expect(buildTrackedUrl("existing123")).toBe("https://openreply.kielymizumoto.com/r/existing123");
    expect(renderMessageWithTracking({message: "Get {link}", trackedLinks: [{slug: "existing123", destinationUrl: "https://example.com"}]})).toBe("Get https://openreply.kielymizumoto.com/r/existing123");
    vi.stubEnv("TRACKING_BASE_URL", "https://override.example.com/");
    expect(getTrackingBaseUrl()).toBe("https://override.example.com");
    expect(getTrackingBaseUrl("https://explicit.example.com/")).toBe("https://explicit.example.com");
  });

  it("extracts a destination URL and replaces it with the tracked placeholder", () => {
    const message =
      "Hey {username}, here is your guide: https://example.com/guide.";
    const url = extractFirstUrl(message);

    expect(url).toBe("https://example.com/guide");
    expect(replaceUrlWithTrackedPlaceholder(message, url)).toBe(
      "Hey {username}, here is your guide: {link}."
    );
  });

  it("renders tracked URLs with username personalization", () => {
    expect(
      renderMessageWithTracking({
        message: "Hey {username}, grab it here: {link}",
        commenterName: "Maya",
        trackedLinks: [
          {
            slug: "abc123",
            destinationUrl: "https://example.com/guide",
          },
        ],
        baseUrl: "https://manychat-alternative.com",
      })
    ).toBe("Hey Maya, grab it here: https://manychat-alternative.com/r/abc123");
  });

  it("can replace a raw destination URL when the placeholder is missing", () => {
    expect(
      renderMessageWithTracking({
        message: "Link: https://example.com/guide",
        trackedLinks: [
          {
            slug: "abc123",
            destinationUrl: "https://example.com/guide",
          },
        ],
        baseUrl: "https://manychat-alternative.com/",
      })
    ).toBe("Link: https://manychat-alternative.com/r/abc123");
  });

  it("matches normalized root URLs with or without trailing slash", () => {
    expect(
      replaceUrlWithTrackedPlaceholder("Link: https://example.com", "https://example.com/")
    ).toBe("Link: {link}");
    expect(
      renderMessageWithTracking({
        message: "Link: https://example.com",
        trackedLinks: [
          {
            slug: "abc123",
            destinationUrl: "https://example.com/",
          },
        ],
        baseUrl: "https://manychat-alternative.com",
      })
    ).toBe("Link: https://manychat-alternative.com/r/abc123");
  });

  it("builds redirect URLs from a base URL", () => {
    expect(buildTrackedUrl("abc123", "https://manychat-alternative.com/")).toBe(
      "https://manychat-alternative.com/r/abc123"
    );
  });
});

describe("campaign analytics helpers", () => {
  it("summarizes DM status rows", () => {
    expect(
      summarizeDmStatuses([
        { status: "SENT", _count: 20 },
        { status: "FAILED", _count: 2 },
        { status: "SKIPPED_RATE_LIMIT", _count: 3 },
        { status: "SKIPPED_PLAN_LIMIT", _count: 1 },
      ])
    ).toEqual({ sent: 20, skipped: 4, failed: 2 });
  });

  it("calculates CTR and handles empty send volume", () => {
    expect(calculateCtr(5, 20)).toBe(25);
    expect(calculateCtr(2, 3)).toBe(66.7);
    expect(calculateCtr(5, 0)).toBe(0);
  });

  it("normalizes top keywords by count", () => {
    expect(
      normalizeTopKeywords([
        { matchedKeyword: "PRICE", _count: 3 },
        { matchedKeyword: null, _count: 9 },
        { matchedKeyword: "LINK", _count: 7 },
      ])
    ).toEqual([
      { keyword: "LINK", count: 7 },
      { keyword: "PRICE", count: 3 },
    ]);
  });
});
