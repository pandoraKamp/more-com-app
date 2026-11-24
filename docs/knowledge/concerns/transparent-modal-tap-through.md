# Transparent modal tap-through
> Android gesture handler only hit-tests ViewGroups that have a background; give transparent-modal pages an opaque root.

## Taps pass through a background-less ViewGroup to the screen under a transparent modal (Android)
<!-- meta: status=current confidence=verified scope=navigation last-verified=2026-11-24 -->
On Android, a tap passes through any `ViewGroup` with no background to whatever sits below it. This includes a screen behind a `presentation: 'transparentModal'` native-stack route. The cause is react-native-gesture-handler's hit test, `shouldHandlerlessViewBecomeTouchTarget` (`node_modules/react-native-gesture-handler/android/src/main/java/com/swmansion/gesturehandler/core/GestureHandlerOrchestrator.kt:865-873`): a `ViewGroup` only becomes a touch target when `getBackground() != null`. `collapsable={false}` does not help, because it keeps the view without giving it a background.
- Seen on 2026-11-24 on a Galaxy A16: tapping blank space just above the accept screen's "Back to homepage" opened Home's Sports banner behind it, pushed on top of `ShareInviteScreen`. The page's full-screen SVG gradient only catches taps on its painted shapes.
- Fix: give the full-screen root of a transparent-modal page an opaque `backgroundColor`. For the accept screen that is `styles.root` in `src/screens/ShareInvite/ShareInviteScreen.tsx`, set to white; the SVG's own base rect is white, so nothing changes visually.
- Leave the notice states (Home is meant to show behind them) without a full-screen root; their bottom sheets have their own backdrop.
