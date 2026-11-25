# Queue-it waiting room in the app

## Summary

High-traffic event dates are behind a Queue-it waiting room. Before the seat picker opens, the app checks the date's event ID against Queue-it's client-side integration config, the same config the web's Queue-it JavaScript client runs. If the date is queued, the app shows the waiting room in a WebView and continues to the seat picker when it's the user's turn.

No backend work is needed. Which events are queued is set up in Queue-it's admin, as for the web.

## Queue-it config

```
GET https://assets.queue-it.net/more/integrationconfig/javascript/queueclientConfig.js
```

The response is a script, not JSON:

```js
window.queueit_clientside_config={"customerId":"more","integrations":[{
  "name":"Test Rule for N7","actionType":"Queue","eventId":"testwrn7",
  "queueDomain":"queue.more.com","validity":15,"redirectLogic":"AllowTParameter",
  "triggers":[{"triggerParts":[
    {"operator":"Equals","valueToCompare":"959217","validatorType":"JSVariableValidator","variableName":"eventId","isNegative":false,"isIgnoreCase":true},
    {"operator":"Equals","valueToCompare":"958327","validatorType":"JSVariableValidator","variableName":"eventId","isNegative":false,"isIgnoreCase":true}
  ],"logicalOperator":"Or"}],
  "removeTokenFromUrl":true,"queryStringPrefix":"qit", ...}]};
QueueIt.Javascript.PageEventIntegration.initQueueClient(window.queueit_clientside_config);
```

`fetchQueueItConfig` takes the object literal after `queueit_clientside_config=`, parses it as JSON, and fetches it fresh on every check (`Cache-Control: no-cache`). It uses plain axios, not `httpClient`, so the user's more.com access token isn't sent to Queue-it.

### Matching (`mapEventQueue(config, eventId)`)

`eventId` is the date's numeric event ID (`MappedEventDate.eventId`). It's the same value the web exposes as the JavaScript variable `eventId`, which the triggers compare against.

1. **Integration:** the first integration with **any** trigger that matches is used.
2. **Trigger:** its `triggerParts` are combined with `logicalOperator`, either `And` or `Or`.
3. **Trigger part:** only `JSVariableValidator` parts on the `eventId` variable can be evaluated. All other validators never match: URL, cookie, user agent and so on.
   - Supported operators: `Equals`, `Contains`, `EqualsAny` (uses `valuesToCompare`) and `ContainsAny`.
   - `isIgnoreCase` and `isNegative` are honoured.
4. **Result:**
   - Matched with `actionType: "Queue"`: queued. Integrations of any other type, such as `Ignore` or `Cancel`, don't queue.
   - No match: not queued.

### Waiting room

```
https://{queueDomain}/?c={customerId}&e={integration.eventId}&t={returnUrl}
returnUrl = {BASE_URL_HOME}/app-queue-return?eventId={eventId}
```

- `queueDomain` falls back to `{customerId}.queue-it.net`.
- `redirectLogic: AllowTParameter` lets Queue-it send the user back to `t`.
- The return URL is never loaded: the app intercepts it. Its path is unique so that no link on the waiting room page is mistaken for it.
- A pass lasts the integration's `validity` in minutes (15 for the test rule).

## Flow

The gate sits where the user picks a date to book.

| Entry point | Where |
| --- | --- |
| "Buy" on an event with one date | `useEventPage.handleBuyPress` (Event and Cinema views) |
| Choosing a date from the date list | `EventDatesScreen.onDateSelected` |
| Switching the date inside the seat picker | `SectionPickerScreen` and `TwoLevelSeatScreen` `onDateConfirmed` (replaces the current screen) |

`useQueueGate().openBooking(eventId, next)`:

1. If the user passed this date's waiting room and the pass is still valid, go to `next`.
2. Otherwise fetch the config and match the date. The buy button shows a spinner, and further taps are ignored until the answer arrives.
3. Then:

| Result | App behaviour |
| --- | --- |
| Not queued | Go to `next` (the seat picker) |
| Queued | Open `QueueScreen` with the waiting room |
| Config can't be fetched or parsed | Stay on the screen and show the toast "Tickets are not available right now. Please try again in a moment." |

`QueueScreen`:

- Loads the waiting room in a WebView, with a spinner while pages load.
- **Exit detection** (`isQueueExitUrl`): the user's turn has come when the WebView navigates off the waiting room's host to the return URL (same host and path), or to any URL with a query parameter ending in `queueittoken`. That also covers prefixed names such as `qit…`, from `queryStringPrefix`.
- On exit, the navigation is blocked, the pass is remembered, and the screen is **replaced** by `next`. Back from the seat picker therefore skips the waiting room.
- Back leaves the queue.
- If the waiting room fails to load, it shows "The waiting room could not be loaded." with "Try again".

Passes are kept in memory per event ID (`helpers/queueClearance.ts`), so restarting the app queues again.

## Code

| File | Role |
| --- | --- |
| `src/api/queue.ts` | `fetchQueueItConfig()`: fetches the script and extracts the config |
| `src/types/queue.ts` | `QueueItClientConfig`, `QueueItIntegration`, `QueueItTrigger`, `QueueItTriggerPart`, `MappedEventQueue` |
| `src/mappings/getEventQueue.ts` | `mapEventQueue` (trigger matching and waiting room URL) and `isQueueExitUrl`. Uses a small URL parser because React Native's `URL` doesn't implement `host` or `searchParams` |
| `src/helpers/queueClearance.ts` | `markQueuePassed` and `hasPassedQueue` |
| `src/hooks/useQueueGate.ts` | `openBooking` and `checking` |
| `src/screens/NativeBooking/QueueScreen.tsx` | Waiting room screen (route `NATIVE_BOOKING_ROUTES.QUEUE`, in `HomeStack`) |
| `src/screens/NativeBooking/components/QueueLoadError.tsx` | Error state with retry |
| `src/constants/toast.ts` | `QueueToastTypes` |
| `DetailsScaffold`, `DetailsLayout`, `EventDetailsButton` | `buyLoading` / `loading` prop for the buy button spinner |

The app has no new native dependency and no env keys; it uses the `react-native-webview` it already has.

## Open points

- **Trigger types:** rules that match on anything other than the `eventId` JavaScript variable are ignored by the app. If an on-sale is set up with URL triggers only (for example, on the event page path), the app won't queue it. Agree with whoever configures Queue-it that on-sales also get an `eventId` trigger.
- **Return URL:** confirm Queue-it accepts `{BASE_URL_HOME}/app-queue-return` as a `t` target (`AllowTParameter`). Some setups restrict redirects to known domains.
- **Translations:** new source strings for Transifex: "Waiting room", "The waiting room could not be loaded.", "Tickets are not available right now. Please try again in a moment." ("Try again" already exists).
- **Deep links** that open the section picker directly don't pass the gate.
- **No enforcement:** the reservation APIs don't check the token, as on the web.

## Testing checklist

Test rule "Test Rule for N7" (`testwrn7`) queues event IDs `959217` and `958327`.

- [ ] An event ID not in any rule opens the seat picker as before. The buy button shows a spinner only while the config loads.
- [ ] `959217` or `958327` opens the `queue.more.com` waiting room, then replaces it with the seat picker when the user passes.
- [ ] Back from the seat picker after a pass returns to the event, not the waiting room.
- [ ] Booking the same date again within 15 minutes skips the waiting room.
- [ ] Back inside the waiting room leaves the queue.
- [ ] With no network, the toast shows and the app stays on the screen.
- [ ] A waiting room that fails to load shows the error, and "Try again" reloads it.
- [ ] The date list and the date switch inside the seat picker are gated.
