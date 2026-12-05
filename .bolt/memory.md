# Project memory

## Product intent & audience

- APKGrab: web app where users paste a Google Play link (or package name like `com.whatsapp`) to get app details and download the APK.
- Fetches app metadata (icon, name, developer, rating) server-side; downloads go through third-party mirrors — the site hosts no APK files itself.
- Paid apps are intentionally blocked; users are redirected to Google Play to purchase.
- Audience: general consumers wanting direct APK downloads; must work well on mobile and desktop.
- Deployment target: Hostinger shared hosting (Unlimited plan). Built `dist/` contents must land in `public_html`; must work from root domain or subfolder (relative asset paths).
- Live site is deployed at exhipper.org/apk.

## Brand personality & voice

- Utility-focused, straightforward, trustworthy; helpful explainer tone ("How it works", FAQ).
- Includes disclaimer that the site isn't affiliated with Google.

## Visual design & UX direction

- Landing-style page: prominent search/paste input with one-click "Paste" button, sample apps to try, big "Download APK" CTA.
- Extra sections: "Recently fetched" apps list, "How it works", FAQ, footer disclaimer.
- Responsive across phone and desktop; smooth animations.
- Download buttons resolve as soon as app details appear; pending state shows spinner + "Preparing download link...", then version + file size; failure state shows "Try again" with explanation; "Download unavailable" message page instead of blank page.
- Error messages include short diagnostic codes (e.g. `status-403`) so failures can be triaged; error text must stay contained within its card (fixed overlap spill onto XAPK/APKCombo cards).

## Decisions, constraints & rationale

- Vite + React + Tailwind stack; base template conventions apply (see `.bolt/prompt` for JSX/Tailwind/lucide/`@/` alias rules).
- Server-side Google Play lookup runs on Bolt's online service; Hostinger serves static files. Recently-fetched apps stored via Bolt's storage feature.
- User wants their own Supabase ownership; agreed path is **Claim** (moves the whole backend service — lookups, APK proxying, recently-fetched list — into their Supabase project) rather than **Connect** (would replace the database and lose data). Requirements explained: Bolt Pro/Teams for Claim button, Supabase org ownership, one-way migration, bandwidth counts against their Supabase plan, free plan pauses after ~1 week of low activity (Resume in dashboard fixes it).
- **Architecture:** live site on Hostinger is static and independent of Bolt; backend jobs run as a hosted service. Builds happen via GitHub Actions, not Bolt; Bolt is editor-only.
- **Bandwidth constraint:** all APK downloads proxy through the backend, counting against its monthly data allowance (free tier ~5 GB). Regular traffic likely requires a paid plan. User informed.
- **Hostinger GitHub deploys (user approved):** GitHub Action builds on each change and commits output to a `hostinger` branch, including public (browser-facing) connection settings only. Flow: push from Bolt → confirm "Build for Hostinger" action passes → hPanel → GIT, repo + `hostinger` branch → target `public_html`, optional Auto Deployment. `public_html` must be cleared first. If action fails on permissions: enable Read and write permissions in repo Actions settings.
- Older manual fallback path remains: upload fresh `dist/` after changes.
- User's phone network blocks APKPure's file infrastructure — fix: downloads proxied through the server (fetches from APKPure, streams to user); device never touches APKPure domains. Verified end-to-end with CapCut (118 MB in ~12s).
- Download opens in a new tab (Bolt Preview iframe blocks in-frame downloads); live deployment doesn't have this restriction. APKCombo/APKMirror buttons remain as fallbacks.
- **Hostinger-side file fetching is blocked by the source (2025):** live site can find app details but file downloads fail for all apps (e.g. Unioil, WhatsApp); same requests work from the test server, so the file source refuses Hostinger's server. Fix shipped (not yet live): Hostinger server retries a second APKPure address with browser-like headers, then falls back to fetching via Bolt's online service (which reintroduces the Bolt-dependency caveat). Diagnosis verified against exhipper.org/apk.
- App types supported include APK and XAPK with separate download cards.

## Open questions & assumptions

- Whether user has completed the Hostinger GIT setup (branch deploy) — instructions given, execution unconfirmed.
- Whether user completed the Supabase Claim flow is unconfirmed; until done, backend still depends on Bolt's service.
- User asked to retest CapCut on phone after the proxy fix — result not yet confirmed.
- Whether the new fallback download flow works on the live site after redeploy is unconfirmed; user was asked to retry Unioil and report the error code if it still fails. Long-term goal: make Hostinger's server work standalone without the Bolt-side fallback.
- Assumes mirror sites cover most apps; very new or regional apps may be missing.
- Whether the server proxy works reliably on all user networks and at bandwidth plan limits is unknown.
- Legal/ToS implications of an APK downloader site not yet addressed.