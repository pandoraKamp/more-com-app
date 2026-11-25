# Preview share link fallback goes to production
> shareInviteDeepLink kill-switch fallback hard-codes www.more.com, so preview links that now enter the app lose their host

## With share_tickets_enabled off, a preview share link now opens its token on www.more.com (production)
<!-- meta: status=current confidence=verified scope=preview-share-link-flag-off-fallback last-verified=2026-11-25 -->
Since I1 added `preview.more.com` to the Android share filter (`android/app/src/main/AndroidManifest.xml:211-212`), a preview share link enters the app. When Remote Config `share_tickets_enabled` is off, `src/navigation/shareInviteDeepLink.ts:39-42` opens `https://www.more.com<path>` in the in-app browser. A preview token is then sent to production, where it is unknown. Before I1 the same link stayed in the browser on preview.more.com. The host is lost because `getStateFromPath` receives only the path. The bouncer at `src/navigation/linking.js:117` has the same habit and sends everything to `www.more.com`. This happens only with the kill switch off and only for preview links (test builds). A fix needs the original host passed through. Found by code review on 2026-11-25, not device-checked.
