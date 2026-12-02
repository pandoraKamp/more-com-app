# Web well known deeplink files
> iOS AASA now includes link-order (2026-11-05) but not order-details; bare more.com and preview.more.com fail verification. Web team owns both files.

## iOS AASA now includes link-order but still excludes order-details; bare more.com and preview.more.com fail App Link verification
<!-- meta: status=current confidence=verified scope=deeplinks last-verified=2026-11-05 -->
Neither file is in this repo; the web team owns both. The iOS file was re-fetched live on 2026-11-05; the rest is from the 2026-11-02 fetch.

**iOS** `https://www.more.com/.well-known/apple-app-site-association` (appID `7SPC4B3X25.com.more.morecom`) has 105 `components`, ending in a catch-all `"/*"` exclude. First match wins, so every path not explicitly included opens in Safari.
- The link-order includes `/_api/orders/*/link-order` and `/_api/orders/*/link-order/` were **added** between 2026-11-02 and 2026-11-05 (components 100-101).
- Evaluating the first-match rule for `/_api/orders/{guid}/link-order` (with and without a trailing slash) lands on those includes, so the vending QR opens the app on iOS once the device has the new file. Apple's CDN caches it; an app install or update refreshes it.
- `/order-details/{guid}` is still not included, so it opens in Safari.
- To add a path, insert an include component **before** the catch-all exclude.

**Android** `https://www.more.com/.well-known/assetlinks.json` grants `handle_all_urls` to `com.more.morecom` with one SHA-256 fingerprint (`96:AD:…:B2:B1`). Verification is per host, not per path, so a new `pathPattern` (like the link-order filter in `android/app/src/main/AndroidManifest.xml`) needs no web change for `www.more.com`.

**Bare `more.com`** answers both files with a 301 to `www.more.com`. Neither Apple (for AASA) nor Android App Link verification follows redirects, so links on `https://more.com/…` do not verify on either platform. **`preview.more.com`** returns a 500 HTML error for both files. On Android 11 and older, one failed host in an `autoVerify` filter fails verification for the whole app, `www.more.com` included. Android 12+ verifies each host separately.

`GET https://www.more.com/_api/orders/00000000-0000-0000-0000-000000000000/link-order` (dummy id, browser UA) returned 500 with an empty body. Anyone without the app gets whatever the server returns for that path, so it needs a browser fallback page.

## Share links use bare more.com, which opens neither app
<!-- meta: status=current confidence=verified scope=deeplinks last-verified=2026-11-23 -->
www builds share links on bare `https://more.com/[xx/]share/<64 hex>`. Bare `more.com` answers both association files with a 301 to www, and neither Apple nor Android verification follows redirects, so as of 2026-11-23 no share link opens either app. Users who tap one land on the web page.
- The app side is ready. `android/app/src/main/AndroidManifest.xml:202-210` has an `autoVerify` filter for `more.com` and `www.more.com` with `pathPattern` `/share/.*` and `/../share/.*`, and `linking.js` routes both forms through `getShareInviteState`.
- Fix (web team): serve `apple-app-site-association` and `assetlinks.json` on bare `more.com` with a 200, or build share links on `www.more.com`. iOS also needs the `/share` include entries in the www AASA, before its catch-all exclude.
- For testing, debug builds never verify App Links (→ knowledge:concerns.md#debug-builds-never-verify-android-app-links). Use `adb shell pm set-app-links-user-selection --user cur --package com.more.morecom true www.more.com more.com` or `morecom://share/<token>`.

## Android does not open www order links with a two-letter locale prefix (/en/order-details/)
<!-- meta: status=current confidence=verified scope=deep-links last-verified=2026-12-02 -->
www's own order list links an order as `https://www.more.com/en/order-details/<contentId>/` (seen 2026-12-02: Order history → order 3565554037 landed on `/en/order-details/60451d02-…/`). The app's Android filter accepts only `/order-details/.*` and `/..-../order-details/.*` (for example `/gr-en/`) on more.com, www and preview (`android/app/src/main/AndroidManifest.xml:184-188`), so `adb shell am start -a android.intent.action.VIEW -d https://www.more.com/en/order-details/<contentId>/ com.more.morecom` answers "unable to resolve Intent". A two-letter-only locale prefix never opens the app. Not checked: whether www emails or sends `/en/` order links to users (the in-site navigation does). For a device check, open the order from the Orders tab instead.
