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
   domain. Do not change the dashboard domain, `NEXTAUTH_URL`, Meta callbacks or
   webhooks, database, encryption key, Redis, or existing campaign records.
4. Verify HTTPS on `go`, a neutral root/login/API/unknown-slug 404, and an existing
   redirect on both domains. A real redirect test records a click; account for
   that test click when reviewing analytics. Never send an Instagram DM just to
   test link generation.
5. Set `TRACKING_BASE_URL=https://go.kielymizumoto.com` on **both Vercel and the
   separate always-on DM worker**, deploy this code to both services, and restart
   the worker. Link buttons, inline links, multi-link messages and public replies
   all use the shared `buildTrackedUrl` function. Vercel deployment alone cannot
   update a worker hosted elsewhere.
6. Confirm a generated URL uses `go` and an existing slug; verify the redirect
   and click record. Old messages and stored link slugs/destinations are untouched.

## Rollback

Unset `TRACKING_BASE_URL` on both services and redeploy/restart. Retain the branded
host and redirect route so already-sent branded links continue to work. Avoid
rolling back the host isolation while the domain remains attached. No database
migration or data rewrite is needed.

## Configuration

`TRACKING_BASE_URL` affects tracking URLs only. Explicit `baseUrl` arguments still
win, and an unset variable preserves the previous origin behavior. The reserved
branded hostname is isolated even before the variable is set, allowing safe staged
rollout. Proxy routing applies to every path, including assets and APIs, but only
changes behavior on the tracking hostname.
