import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy, config } from "../proxy";

afterEach(() => vi.unstubAllEnvs());
describe("tracking host isolation", () => {
  it.each(["/", "/login", "/dashboard", "/settings", "/api/auth/session", "/api/webhook", "/_next/static/app.js", "/favicon.ico", "/r", "/r/a/extra"])("blocks app content at %s with a plain response", async (path) => {
    const response = proxy(new NextRequest(`https://go.kielymizumoto.com${path}`, {headers: {cookie: "authjs.session-token=existing"}}));
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not found");
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("content-type")).toContain("text/plain");
  });
  it("uses the public Host when Next's internal URL is localhost", async () => {
    const response = proxy(new NextRequest("http://localhost:3318/", {headers: {host: "go.kielymizumoto.com"}}));
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not found");
  });
  it("matches every path, including APIs and assets", () => {
    expect(config.matcher).toEqual(["/:path*"]);
  });
  it.each(["GET", "HEAD"])("passes %s redirect requests to existing click handling", (method) => {
    const response = proxy(new NextRequest("https://go.kielymizumoto.com/r/existing123", {method}));
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-robots-tag")).toContain("noindex");
  });
  it("blocks non-read methods even at redirect paths", () => {
    expect(proxy(new NextRequest("https://go.kielymizumoto.com/r/a", {method: "POST"})).status).toBe(404);
  });
  it("keeps dashboard auth and webhook routing on the dashboard host", () => {
    expect(proxy(new NextRequest("https://openreply.kielymizumoto.com/dashboard")).headers.get("location")).toContain("/login");
    expect(proxy(new NextRequest("https://openreply.kielymizumoto.com/api/webhook", {method: "POST"})).headers.get("x-middleware-next")).toBe("1");
    expect(proxy(new NextRequest("https://openreply.kielymizumoto.com/r/existing123")).headers.get("x-middleware-next")).toBe("1");
  });
});
