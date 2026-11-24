# Queue-it waiting room in the app

## Summary

High-traffic event dates are behind a Queue-it waiting room. Before the seat picker opens, the app asks the queue API whether the date is queued. If it is, the app shows Queue-it's waiting room in a WebView and continues to the seat picker when it's the user's turn.

This follows the PAO BC app (`pao-bc-app`, Flutter) so both apps share one backend contract and one flow.

## Queue API

```
GET {QUEUE_API_URL}/queues?eventId=<id>[,<id>…]
X-Client-Id: {QUEUE_API_CLIENT_ID}        (sent only when set)
```

`eventId` is the date's numeric event ID (`MappedEventDate.eventId`).

```json
{
  "data": {
    "items": [
      {
        "eventId": "940269",
        "queue": true,
        "queueId": "…",
        "customerId": "more",
        "queueDomain": "…",
        "queueUrl": "https://…",
        "returnUrl": "https://…",
        "validityMinutes": 20,
        "name": "…",
        "action": "…"
      }
    ],
    "updatedAt": "…"
  }
}
```

How the app reads the answer (`mapEventQueue`):

- `queue: false`: the date isn't queued.
- `queue: true`: the waiting room URL is `queueUrl`. If that's missing, it's built as `https://{queueDomain or customerId.queue-it.net}/?c={customerId}&e={queueId}&t={returnUrl}`. If no URL can be made at all, the answer counts as unavailable.
- `validityMinutes`: how long a pass lasts. If it's missing or 0, the pass lasts for the rest of the app session.
- No entry for the date, or a failed request: unavailable.

The request uses plain axios, not `httpClient`, so the user's more.com access token isn't sent to the queue service.

## Flow

The gate sits where the user picks a date to book. That is the same point as PAO BC's "Buy tickets" button.

| Entry point | Where |
| --- | --- |
| "Buy" on an event with one date | `useEventPage.handleBuyPress` (Event and Cinema views) |
| Choosing a date from the date list | `EventDatesScreen.onDateSelected` |
| Switching the date inside the seat picker | `SectionPickerScreen` and `TwoLevelSeatScreen` `onDateConfirmed` (replaces the current screen) |

`useQueueGate().openBooking(eventId, next)`:

1. If the user passed this date's waiting room and the pass is still valid, go to `next`.
2. Otherwise ask the queue API. The buy button shows a spinner, and further taps are ignored until the answer arrives.
3. Then:

| Answer | App behaviour |
| --- | --- |
| Not queued | Go to `next` (the seat picker) |
| Queued | Open `QueueScreen` with the waiting room |
| Unavailable | Stay on the screen and show the toast "Tickets are not available right now. Please try again in a moment." |

`QueueScreen`:

- Loads the waiting room URL in a WebView, with a spinner while pages load.
- **Exit detection** (`isQueueExitUrl`): the user's turn has come when the WebView navigates off the waiting room's host to the `returnUrl` (same host and path) or to any URL with a `queueittoken` query parameter. The navigation is blocked, the pass is remembered, and the screen is **replaced** by `next`. Back from the seat picker therefore skips the waiting room.
- Back leaves the queue.
- If the waiting room fails to load, it shows "The waiting room could not be loaded." with "Try again".

Passes are kept in memory per event ID (`helpers/queueClearance.ts`), so restarting the app queues again. This matches PAO BC, where the pass lives in the page's bloc state.

## Code

| File | Role |
| --- | --- |
| `src/api/queue.ts` | `fetchEventQueues(eventIds)` |
| `src/types/queue.ts` | `EventQueueDto`, `EventQueuesResponse`, `MappedEventQueue` |
| `src/mappings/getEventQueue.ts` | `mapEventQueue` and `isQueueExitUrl`. Uses a small URL parser because React Native's `URL` doesn't implement `host` or `searchParams` |
| `src/helpers/queueClearance.ts` | `markQueuePassed` and `hasPassedQueue` |
| `src/hooks/useQueueGate.ts` | `openBooking` and `checking` |
| `src/screens/NativeBooking/QueueScreen.tsx` | Waiting room screen (route `NATIVE_BOOKING_ROUTES.QUEUE`, in `HomeStack`) |
| `src/screens/NativeBooking/components/QueueLoadError.tsx` | Error state with retry |
| `src/constants/toast.ts` | `QueueToastTypes` |
| `DetailsScaffold`, `DetailsLayout`, `EventDetailsButton` | `buyLoading` / `loading` prop for the buy button spinner |
| `.env`, `.env.staging`, `.env.preview`, `src/types/react-native-config.d.ts` | `QUEUE_API_URL`, `QUEUE_API_CLIENT_ID` |

The app has no new native dependency; it uses the `react-native-webview` it already has.

## Differences from PAO BC

- **Several dates:** PAO BC events have a single date. Here the date list and the date switch inside the seat picker are gated too, so picking a queued date can't skip the queue.
- **Navigation:** PAO BC returns `true` from the queue page and continues from the event page. Here `QueueScreen` replaces itself with the booking screen it was opened for, which avoids passing callbacks through navigation params.

## Open points

- **Backend:** confirm the queue service answers for more.com event IDs. Confirm the URLs too: currently production `https://sportsclubs.more.com/v1` and stage `https://sportsclubs-stage.more.com/v1`, the PAO BC hosts. `.env.preview` points to stage for now.
- **Client ID:** what `X-Client-Id` the more.com app should send. PAO BC sends `pao-bc`; it's left empty here.
- **Translations:** new source strings for Transifex: "Waiting room", "The waiting room could not be loaded.", "Tickets are not available right now. Please try again in a moment." ("Try again" already exists).
- **Deep links** that open the section picker directly don't pass the gate (PAO BC has the same gap).
- **No enforcement:** the reservation APIs don't check the token, as on the web and in PAO BC.

## Testing checklist

- [ ] An unqueued date opens the seat picker as before. The buy button shows a spinner only while the check runs.
- [ ] A queued date opens the waiting room, then replaces it with the seat picker when the user passes.
- [ ] Back from the seat picker after a pass returns to the event, not the waiting room.
- [ ] Booking the same date again within `validityMinutes` skips the check.
- [ ] Back inside the waiting room leaves the queue.
- [ ] A failed or empty queue API answer shows the toast and stays on the screen.
- [ ] A waiting room that fails to load shows the error, and "Try again" reloads it.
- [ ] The date list and the date switch inside the seat picker are gated.
- [ ] Both waiting-room exits work: the return URL, and a URL with `queueittoken`.
