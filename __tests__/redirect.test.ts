import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    trackedLink: {
      findUnique: vi.fn(),
    },
    linkClick: {
      create: vi.fn(),
    },
  },
}));

vi.mock("@/lib/db/client", () => ({
  prisma: mockPrisma,
}));

import { GET } from "../app/r/[slug]/route";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("tracked link redirect route", () => {
  it.each(["https://manychat-alternative.com", "https://go.kielymizumoto.com"])("logs a workspace-isolated click and redirects from %s", async (origin) => {
    mockPrisma.trackedLink.findUnique.mockResolvedValue({
      id: "link_123",
      workspaceId: "workspace_123",
      automationId: "automation_123",
      destinationUrl: "https://example.com/offer",
      automation: {
        instagramAccountId: "instagram_account_123",
      },
    });
    mockPrisma.linkClick.create.mockResolvedValue({});

    const response = await GET(
      new Request(`${origin}/r/abc123`, {
        headers: {
          "user-agent": "vitest",
          referer: "https://instagram.com/",
          "x-forwarded-for": "203.0.113.10",
        },
      }) as Parameters<typeof GET>[0],
      { params: Promise.resolve({ slug: "abc123" }) }
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://example.com/offer");
    expect(mockPrisma.trackedLink.findUnique).toHaveBeenCalledWith({
      where: { slug: "abc123" },
      select: expect.any(Object),
    });
    expect(mockPrisma.linkClick.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        workspaceId: "workspace_123",
        automationId: "automation_123",
        instagramAccountId: "instagram_account_123",
        trackedLinkId: "link_123",
        userAgent: "vitest",
        referrer: "https://instagram.com/",
      }),
    });
  });

  it("redirects unknown slugs to the homepage without logging a click", async () => {
    mockPrisma.trackedLink.findUnique.mockResolvedValue(null);

    const response = await GET(
      new Request("https://manychat-alternative.com/r/missing") as Parameters<
        typeof GET
      >[0],
      { params: Promise.resolve({ slug: "missing" }) }
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://manychat-alternative.com/");
    expect(mockPrisma.linkClick.create).not.toHaveBeenCalled();
  });
  it("returns a neutral 404 for an unknown branded slug without recording a click", async () => {
    mockPrisma.trackedLink.findUnique.mockResolvedValue(null);
    const response = await GET(new Request("https://go.kielymizumoto.com/r/missing") as Parameters<typeof GET>[0], {params: Promise.resolve({slug: "missing"})});
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not found");
    expect(mockPrisma.linkClick.create).not.toHaveBeenCalled();
  });

  it("returns a neutral response if branded click storage is unavailable", async () => {
    mockPrisma.trackedLink.findUnique.mockRejectedValueOnce(new Error("Database unavailable"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await GET(new Request("https://go.kielymizumoto.com/r/abc123") as Parameters<typeof GET>[0], {params: Promise.resolve({slug: "abc123"})});
      expect(response.status).toBe(503);
      expect(await response.text()).toBe("Temporarily unavailable");
      expect(response.headers.get("content-type")).toContain("text/plain");
    } finally { log.mockRestore(); }
  });

});
