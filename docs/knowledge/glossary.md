# Glossary

> Project-specific terminology, acronyms, internal codenames, and domain
> jargon a new session would otherwise misunderstand. Use only for terms
> that are ambiguous, non-obvious in code, or expensive to rediscover.
> Do not duplicate stack, architecture, or naming-convention content.

Write one self-contained entry per finding, naming concrete symbols and paths inline — the injected digest quotes only each heading's first content line, so a finding split across sections may never surface.

## Terms
<!-- meta: status=current confidence=verified scope=glossary last-verified=2026-09-18 -->

Greek ticketing domain (more.com is a Greek event-ticketing platform). Entries marked (inferred) come from commit history or names only and were not confirmed against a definition in code; all others were verified against the cited source.

### HMS
Huawei Mobile Services — Huawei devices without Google Play services. Detected via `DeviceInfo.getManufacturer()` (`App.tsx:249-255`) into `useUserStore.isHuaweiDevice`; today it only hides the "open in maps app" button (`src/screens/Search/MapButton.tsx:19-23`) and selects the native `HttpModule.kt` client via `src/api/NativeHttpClient.ts`; `src/screens/Search/HuaweiMap.tsx` is unreferenced (→ knowledge:architecture.md#huaweimaptsx-is-fully-dead-code-ishuaweidevice-reaches-custommap-as-an-unused-prop).

### Olympiacos cases
Special-casing for Olympiacos FC ticketing keyed by `PRODUCER_ID_OLYMPIACOS = 2538` (`src/types/reservation.ts:316`): SportsCard waiver, terms modal, and the access-denied bottom sheet opened when finalize returns `FinalizeErrorCode.OlympiacosAccessDenied = 70001` (`src/hooks/useSubmitReservation.ts:36`, checked at `src/screens/Reservation/ReservationPaymentMethods.tsx:148-149`). Per-ticket-holder rejection reasons are `TicketPersonReasonCode` 101-108 (coupon/member card) and shared athletic codes 109-112/401/403 (fancard) in `useSubmitReservation.ts:50-63`. These are domain codes, not HTTP statuses — HTTP 401 in this app is generic bearer-token expiry (`src/api/authInterceptor.ts:192`). Commits: `6884d55c`, `726fc128`, `34e4359d`.

### KOK / PRODUCER_ID_KOK
`PRODUCER_ID_KOK = 4420` (`src/types/reservation.ts:317`) — a second sports federation with its own ticket-person field (`kokAgeField`) and reason codes 201-213 (`KOKMissingFancard`..`KOKUseOtherMethod`, `src/hooks/useSubmitReservation.ts:65-78`), handled analogously to Olympiacos.

### GSIS / AFM
GSIS is the Greek General Secretariat of Information Systems (tax authority); AFM is the Greek VAT/tax number. `getGsisCompany(vat)` (`src/api/reservation.ts:55`) returns a `GsisCompany` (fiscal office, address, region, profession) used for invoice billing, called from `src/screens/Reservation/ReservationBilling.tsx:52` when the billing type is `'invoice'`.

### billing type: receipt vs invoice
`src/types/reservation.ts:214,271` — a reservation is billed either as a `'receipt'` (απόδειξη, the default set in `src/screens/Reservation/ReservationFormProvider.tsx:36`) or an `'invoice'` (τιμολόγιο, business purchase, requires the GSIS/AFM lookup above).

### DeliveryMethod
Enum in `src/types/reservation.ts:319-322`: `Collect = '2'` (pick up) and `Ship = '3'` (postal shipping), stored as `deliveryMethodId` in `ReservationFormValues` (`src/screens/Reservation/ReservationFormProvider.tsx:28`).

### AMKA
Greek social-security number (ΑΜΚΑ) collected in ticket-holder forms; commit `3315877a` "small fix for kids AMKA". (inferred)

### gov barcode / gov wallet
A government-issued barcode rendered on tickets in OrderDetails, distinct from the Apple/Google wallet pass; `src/screens/OrderDetails/OrderDetailsScreen.tsx:90` gates a `GovWalletBanner` on `orderDetails.isGovWalletEnabled`. Commits `8712239d`, `e5681771`. (partly inferred)

### Smart Checkout
The hosted payment step after `finalizeReservation` succeeds: `src/hooks/useSubmitReservation.ts:240-241` pushes `RESERVATION_ROUTES.SMART_CHECKOUT` (`'SmartCheckoutScreen'`, `src/screens/SmartCheckout/`) with the `paymentUrl` returned by the backend.

### linkUnregistered
`POST Orders/Orders/link-unregistered` (`src/api/orders.ts:7-30`) attaches past guest-checkout orders to the now-registered account by email/mobile; fired once per `OrderHistory` mount when `user?.id` exists (`src/screens/Orders/OrderHistory.tsx:62-77`).

### event settings (fetchEventSettings)
`GET _api/events/settings` (`src/api/home.ts:61-82`); on a `RESPONSE_TOO_LARGE` client error it returns `null` so the caller keeps the previously persisted `eventSettings` (`home.ts:73-78`). Called from `src/hooks/useInitialize.ts:204`.

### streaming info
Per-order data for streamed events: `streamingInfoMutation` in `src/screens/OrderDetails/OrderDetailsScreen.tsx:184`, fired when `isStreaming` (`:213`) and polled under query key `['streamingInfo', contentId]` (`src/screens/OrderDetails/helpers/orderPollingHelpers.ts:80,102`).

### region
Two unrelated meanings: a `GsisCompany` address field (`src/types/orderDetails.ts:179`) and the MapView camera region (lat/lng/deltas) in `src/hooks/useFilterByRegion.ts:43,147`.

### Mini site
A web property at `Config.MINI_SITE_URL`; `src/utils/walletPasses.ts:36-60` builds `{MINI_SITE_URL}/_api/ticket-management/GetAppleWalletPass/{contentId}/{ticketId}` fallback URLs against it. (other uses not yet catalogued)

### EVP-12453 / EVP-10574
Jira tickets referenced in code: EVP-12453 — the one-time location permission re-prompt (`LocationPermissionModule`, `src/helpers/permissions.ts:50-71`); EVP-10574 — the banner view/click analytics requirement (`src/hooks/useBannerTracking.ts:12`).

### tx / Transifex
The i18n SaaS. `tx` is the `@transifex/native` singleton initialised in `App.tsx:43-46`; components read strings with `useT()` from `@transifex/react`; `yarn tx-push` uploads source strings.
