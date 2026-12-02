# Device tap coordinates
> Reused screen coordinates on adb device runs hit the wrong control; tap only nodes from the current dump.

## Tab-bar coordinates tapped on a screen without a tab bar hit Add event to Calendar
<!-- meta: status=current confidence=verified scope=device-testing last-verified=2026-12-02 -->
During the `PLAN-recipient-holder-details` device run (Samsung `RFGL517Q14Y`, 2026-12-02), the main agent tapped the Profile tab's coordinates (`971,2140`) while the Shared Order screen was on top. That screen is pushed over the tabs and has no tab bar, so the tap hit "Add event to Calendar" (`y≈2137`) and Android asked for calendar access (answered "Don't allow"; nothing changed). Why: tab-bar coordinates were reused from a screen that shows the tab bar. How to avoid: dump the screen (`uiautomator dump`) and tap only a node read from the current dump; go Back to a tab root before tapping a tab.
