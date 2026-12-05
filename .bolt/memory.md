# Project memory

## Product intent & audience

- APKGrab: web app where users paste a Google Play link (or package name like `com.whatsapp`) to get app details and download the APK.
- Fetches app metadata (icon, name, developer, rating) server-side; downloads go through third-party mirrors — the site hosts no APK files itself.
- Paid apps are intentionally blocked; users are redirected to Google Play to purchase.
- Audience: general consumers wanting direct APK downloads; must work well on mobile and desktop.
- Site now lives at **exhipper.org/apk** (moved from root). Root address still holds an older copy; user was offered help removing it. Site runs independently on Hostinger — search, download links, and file fetching all happen on the Hostinger server; Bolt is editor-only, with the Bolt-side fallback only as backup when APKPure refuses Hostinger.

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
- Recently-fetched apps stored via Bolt's storage feature.
- User wants their own Supabase ownership; agreed path is **Claim** (moves the whole backend service — lookups, APK proxying, recently-fetched list — into their Supabase project) rather than **Connect** (would replace the database and lose data). Requirements explained: Bolt Pro/Teams for Claim button, Supabase org ownership, one-way migration, bandwidth counts against their Supabase plan, free plan pauses after ~1 week of low activity (Resume in dashboard fixes it).
- **Bandwidth constraint:** all APK downloads proxy through the backend, counting against its monthly data allowance (free tier ~5 GB). Regular traffic likely requires a paid plan. User informed.
- **Deploys:** user approved GitHub-based deploys to Hostinger. A newer "Deploy Bolt app to /apk" action now auto-uploads changes to exhipser.org/apk. Earlier flow: build on each change → commit output to a `hostinger` branch → hPanel GIT deploy of that branch to `public_html` (must be cleared first), with public-only connection settings; if the action fails on permissions, enable Read and write permissions in repo Actions settings. Older manual fallback: upload fresh `dist/` after changes.
- User's phone network blocks APKPure's file infrastructure — fix: downloads proxied through the server (fetches from APKPure, streams to user); device never touches APKPure domains. Verified end-to-end with CapCut (118 MB in ~12s).
- Download opens in a new tab (Bolt Preview iframe blocks in-frame downloads); live deployment doesn't have this restriction. APKCombo/APKMirror buttons remain as fallbacks.
- **Hostinger-side file fetching blocked by source (2025):** live site finds app details but file downloads failed for all apps; the file source refuses Hostinger's server. Fix: Hostinger server retries a second APKPure address with browser-like headers, then falls back to fetching via Bolt's online service (Bolt-dependency caveat). A later update broke app search (every app "not found"); this is now fixed and search works in testing — **not yet live until the /apk deploy runs**. Diagnosis verified against the live site.
- App types supported include APK and XAPK with separate download cards.

## Open questions & assumptions

- Whether the latest fix (search restored) has deployed to exhipser.org/apk via the new GitHub action — user must confirm; asked to retest Unioil on phone and report any error code.
- Whether user completed the Supabase Claim flow is unconfirmed; until done, the backup fallback depends on Bolt's service.
- Whether CapCut still downloads on user's phone after the proxy fix — unconfirmed.
- Long-term goal: make Hostinger's server work standalone without the Bolt-side fallback.
- Whether user wants the older copy removed from the root address exhipser.org — help offered, unconfirmed.
- Assumes mirror sites cover most apps; very new or regional apps may be missing.
- Whether the server proxy works reliably on all user networks and at bandwidth plan limits is unknown.
- Legal/ToS implications of an APK downloader site not yet addressed.