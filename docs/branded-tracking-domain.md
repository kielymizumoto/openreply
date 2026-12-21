# Branded tracking domain

The dashboard remains at `https://openreply.kielymizumoto.com`.
The branded tracking host is `go.kielymizumoto.com`; it serves only existing
`/r/<slug>` click redirects. Every other path returns a plain, unbranded 404,
including login, dashboard, APIs, icons, and application assets. Unknown branded
slugs also return a plain 404. Existing dashboard-domain redirect URLs still work.

## Rollout

1. Run the tracking, redirect, domain-isolation, DM-worker, OAuth and webhook tests.
2. Deploy routing protection to Vercel **before** attaching the tracking domain.
   Keep `TRACKING_BASE_URL` unset until DNS and HTTPS have been verified.
3. Add `go.kielymizumoto.com` to the existing OpenReply project without a redirect
   to the dashboard domain. Use the exact CNAME target reported by Vercel for this
   domain. For this project Vercel requires a CNAME named `go` targeting
   `293f158858304f41.vercel-dns-017.com` (TTL: 1 hour). Do not change the
   dashboard domain, `NEXTAUTH_URL`, Meta callbacks or
   webhooks, database, encryption key, Redis, or existing campaign records.
4. Verify HTTPS on `go`, a neutral root/login/API/unknown-slug 404, and an existing
   redirect on both domains. A real redirect test records a click; account for
   that test click when reviewing analytics. Never send an Instagram DM just to
   test link generation.
5. Enable the verified origin in `config/tracking-domains.json`, mapping the
   dashboard URL to its tracking URL. This shared, non-secret configuration is
   deployed to both the web app and the worker through their existing GitHub
   deployment integrations. `TRACKING_BASE_URL` remains an optional override on
   either service. Link buttons, inline links, multi-link messages and public
   replies all use the shared `buildTrackedUrl` function. The worker heartbeat
   exposes `trackingBaseUrl` to verify the actual worker configuration after
   deployment without sending a test Instagram DM.
6. Confirm a generated URL uses `go` and an existing slug; verify the redirect
   and click record. Old messages and stored link slugs/destinations are untouched.

## Rollback

Remove the dashboard mapping from `config/tracking-domains.json`, unset any
`TRACKING_BASE_URL` overrides on both services, and redeploy/restart. Retain the branded
host and redirect route so already-sent branded links continue to work. Avoid
rolling back the host isolation while the domain remains attached. No database
migration or data rewrite is needed.

## Configuration

`TRACKING_BASE_URL` affects tracking URLs only. Explicit `baseUrl` arguments still
win, followed by the environment override, the dashboard-to-tracking mapping,
and the previous origin behavior for unmapped deployments. The reserved
branded hostname is isolated even before the variable is set, allowing safe staged
rollout. Proxy routing applies to every path, including assets and APIs, but only
changes behavior on the tracking hostname.

## Activation validation

DNS must resolve from the authoritative Wix nameservers and public resolvers,
and HTTPS must validate without certificate bypasses. The deployment adds no
migrations or campaign updates. The optional heartbeat `trackingBaseUrl` is an
additive operational field; older worker heartbeats remain readable.

## Previous temporary safety rollback

Following a failed real Instagram in-app-browser test, the production mapping was
temporarily pointed back to `https://openreply.kielymizumoto.com` for newly generated links.
The branded hostname remains attached and redirect-only so previously generated
`go` URLs can still resolve. Do not re-enable the branded origin until an actual
failed DM URL has been tested through its full redirect chain and verified from
Instagram. Root/unknown-slug checks alone do not verify a real campaign URL.

## Current activation

Branded generation is re-enabled at the user's request after public DNS and the
actual `/r/UNKXHjr5TQ` redirect were rechecked. The shared production mapping uses
`https://go.kielymizumoto.com`; both services must report successful deployment,
and the live worker heartbeat must confirm that tracking origin. Local recursive
resolvers may retain an earlier negative DNS response after public DNS updates.
Campaign data, authentication URLs, connections, webhooks, analytics and existing
redirect routes are unchanged by activation.
