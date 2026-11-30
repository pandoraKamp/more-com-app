# Brief: Subagent 1 — accept screen and Orders list — PLAN-preview-fixes-5-accept-screen

Plan `docs/plans/PLAN-preview-fixes-5-accept-screen.md`, row "Subagent 1 — accept screen and Orders list", agent
`software-engineer`.

## Why
Batch 5 of the 2026-11-25 preview device run: the accept screen and the Orders list differ from the prototype
(`docs/design/prototype.html`, values in the plan's `## Problem`). I2: `InvitePage` centres its content and has no
picture (`styles.page` `justifyContent: 'center'`). I3: `otherAccount` gets "Tickets waiting for you". I4: `SignInSheet`
passes `profile_3d.png` through `BottomSheet`'s `image` (84) and shows the text regular 16. I5: `ShareInviteNotice`
shows `MoreIcons` `warning-sign` at 48; `AlmostThereSheet` has no icon. R3: `OrderTitle`'s "Shared by" text has no line
limit and `styles.row` centres the count. R4: `SharedByPill` text is `caption` with 4 above it. The owner's rulings:
`docs/knowledge/patterns/design-source-precedence.md`. The owner answered the plan's decision 1 with (b) on
2026-11-30: only a shared order's Order Details header row aligns to the bottom (the count level with the pill; the
two Pending badges keep their own `alignSelf: 'flex-start'`); every other order's header stays centred.

## Files Owned
- `src/screens/ShareInvite/ShareInviteScreen.tsx`
- `src/screens/ShareInvite/ShareInviteNotice.tsx`
- `src/components/icons/WarningOutlineIcon.tsx`
- `src/screens/OrderDetails/OrderDetails.tsx`
- `src/screens/Orders/OrderHeader.tsx`

## Files Read-Only
- `__tests__/shareInviteLayout.test.tsx` — the contract (the main agent wrote it; it fails 3 of 3 before your edits).
- `src/components/BottomSheet.tsx` — how `icon`, `image`, `title` and `titleAlign` render (icon or image, Spacer 4,
  title, children); you do not change it.
- `src/components/icons/SendTicketsIcon.tsx` — the react-native-svg icon pattern to mirror.
- `src/screens/OrderDetails/SharedOrderContext.tsx` — `useSharedOrder()` returns the share (`shareId`, `sharedBy`) on
  a shared order and `null` on any other.
- `src/theme/index.ts` — `orange[500]` is `#fcb041`; `fontSize` `body1` 18, `overline` 12.
- `docs/design/prototype.html` — only if a value here looks wrong (`.a-accept`, `.dev .signin`, `notice()`,
  `ICONS.warnOutline`, `.a-order`, `.lbl.sm`).
- Do not edit: `src/screens/ShareInvite/ShareInviteCard.tsx`, `src/screens/ShareInvite/useShareInvite.ts`,
  `src/components/BottomSheet.tsx`, `src/screens/LinkOrder/LinkOrderContent.tsx`,
  `src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx`, the test.

## What exists today
- `ShareInviteScreen.tsx` (385 lines at `e0eb895e`): `SignInSheet` (`forwardRef`, `BottomSheet` with `image=
  {profileImage}`), `AlmostThereSheet` (`BottomSheet` with `title={t('Almost there')}`, Spacer 8, `styles.sheetText`,
  Spacer 24, `PrimaryButton`), `InvitePage` (title ternary on `view === 'otherAccount'`), `styles.page`,
  `styles.sheetText`. Only the two sheets use `sheetText`; only `SignInSheet` uses `profileImage`.
- `ShareInviteNotice.tsx`: `BottomSheet` with `title`, `titleAlign="center"`, `icon={<MoreIcons name="warning-sign"
  size={48} color={Theme.colors.orange[500]} />}`, `onClose`, then Spacer 8, text, Spacer 24, `PrimaryButton`: the
  same layout as `AlmostThereSheet`. Its only user is `ShareInviteScreen.tsx` (`InviteNotice`).
- `OrderDetails.tsx` `OrderTitle` (the pill `Text` at about line 91; it already calls `useSharedOrder()`) and the
  `OrderDetails` component (about lines 98-203), whose five order states each render `<View style={styles.row}>`
  (about lines 130, 149, 166, 182, 196); `styles.row` is at about line 211. The file is not Prettier-clean at HEAD
  (the PENDING branch's indent, `alignSelf: 'flex-start'` without a comma): format only the lines you write, and keep
  the PENDING branch's existing indent.
- `OrderHeader.tsx` `SharedByPill` (`Spacer spacing={4}` then `styles.sharedPill`) and `styles.sharedText`
  (`fontSize: Theme.fonts.fontSize.caption`). Another `<Spacer spacing={4} />` (the PENDING status) stays.
- Pattern to mirror for the icon: `SendTicketsIcon` (a default-exported arrow function returning `<Svg>`). Do not copy
  its `color` prop: the warning icon has one colour.
- The tickets picture is `assets/images/orders_3d.png` (the prototype's `IMG.tickets3d`, re-encoded); the sign-in
  picture is `assets/images/login_3d.png` (batch 4). Add no image.

## Steps
1. **`ShareInviteScreen.tsx` imports and constants.** `import { StyleSheet, Text, View } from 'react-native';` becomes
   `import { Image, StyleSheet, Text, View } from 'react-native';`. Replace the `profileImage` line with:
   ```tsx
   const signInImage = require('../../../assets/images/login_3d.png');
   const ticketsImage = require('../../../assets/images/orders_3d.png');
   ```
   Above `type ScreenView = …`, add:
   ```tsx
   // The prototype's accept page starts 153 below the status bar (`.a-accept` padding-top).
   const PAGE_TOP = 153;

   ```
2. **I4, `SignInSheet`.** Its body becomes:
   ```tsx
       <BottomSheet ref={ref} titleAlign="center" enableDynamicSizing>
         <Image source={signInImage} resizeMode="contain" style={styles.signInImage} />
         <Spacer spacing={16} />
         <Text style={styles.signInTitle}>{t('Sign in or create an account to accept the tickets.')}</Text>
         <Spacer spacing={16} />
         <PrimaryButton primaryLabel={t('Sign in')} onPress={onSignIn} />
       </BottomSheet>
   ```
3. **I5, `AlmostThereSheet`.** Keep `t` and `text`; its `return` becomes:
   ```tsx
     return (
       <ShareInviteNotice
         ref={ref}
         title={t('Almost there')}
         text={text}
         buttonLabel={t('Sign out')}
         onPress={onSignOut}
       />
     );
   ```
4. **I2, I3, `InvitePage`.** `<View style={[styles.page, { paddingTop: top, paddingBottom: bottom }]}>` becomes
   `<View style={[styles.page, { paddingTop: top + PAGE_TOP, paddingBottom: bottom }]}>`. The three-line title `Text`
   (the `view === 'otherAccount'` ternary) becomes:
   ```tsx
               <Image source={ticketsImage} resizeMode="contain" style={styles.ticketsImage} />
               <Spacer spacing={8} />
               <Text style={styles.title}>{t('Tickets shared with you')}</Text>
   ```
5. **Styles.** In `styles.page` delete `justifyContent: 'center',` and add right after the `page` block
   `ticketsImage: { width: 84, height: 84 },`. Replace the whole `sheetText` block with:
   ```tsx
     signInImage: { width: 96, height: 96 },
     signInTitle: {
       fontFamily: Theme.fonts.fontFamily.extrabold,
       fontSize: Theme.fonts.fontSize.body1,
       lineHeight: 22,
       color: Theme.colors.darkBlue[900],
       textAlign: 'center',
     },
   ```
   The two image styles stay on one line each: the file ends at 394 lines (cap 400).
6. **`ShareInviteNotice.tsx`.** `import { MoreIcons } from '@components/icons';` becomes `import WarningOutlineIcon
   from '@components/icons/WarningOutlineIcon';`; `onClose: () => void;` becomes `onClose?: () => void;`; the `icon`
   prop becomes `icon={<WarningOutlineIcon />}`. `Theme` stays (the text style uses it).
7. **New `src/components/icons/WarningOutlineIcon.tsx`**, exactly:
   ```tsx
   import React from 'react';
   import Svg, { Path } from 'react-native-svg';

   import { Theme } from '@theme';

   const STROKE = {
     stroke: Theme.colors.orange[500],
     strokeWidth: 2,
     strokeLinecap: 'round',
     strokeLinejoin: 'round',
   } as const;

   // Outline warning triangle of the prototype's notices (`ICONS.warnOutline` in docs/design/prototype.html), 40x40.
   const WarningOutlineIcon = () => (
     <Svg width={40} height={40} viewBox="0 0 40 40" fill="none">
       <Path
         {...STROKE}
         d="M8.04595 28.2829L17.9447 9.56995C18.1424 9.19625 18.4382 8.88353 18.8004 8.66541C19.1626 8.44729 19.5774 8.33203 20.0002 8.33203C20.423 8.33203 20.8377 8.44729 21.1999 8.66541C21.5621 8.88353 21.858 9.19625 22.0557 9.56995L31.9544 28.2829C32.1402 28.6361 32.2314 29.0313 32.219 29.4302C32.2066 29.829 32.0911 30.2178 31.8838 30.5588C31.6764 30.8997 31.3843 31.1811 31.0359 31.3756C30.6874 31.5701 30.2946 31.6709 29.8955 31.6684H10.1004C9.70171 31.6702 9.30939 31.5687 8.96157 31.3739C8.61374 31.1792 8.32224 30.8977 8.11543 30.5569C7.90862 30.216 7.79353 29.8275 7.78135 29.429C7.76918 29.0306 7.86033 28.6357 8.04595 28.2829Z"
       />
       <Path {...STROKE} d="M19.998 16.1133V22.7798" />
       <Path
         fill={Theme.colors.orange[500]}
         stroke={Theme.colors.orange[500]}
         d="M19.998 25.5C20.6422 25.5002 21.1641 26.0228 21.1641 26.667C21.1639 27.311 20.6421 27.8328 19.998 27.833C19.3539 27.833 18.8312 27.3111 18.8311 26.667C18.8311 26.0227 19.3537 25.5 19.998 25.5Z"
       />
     </Svg>
   );

   export default WarningOutlineIcon;
   ```
8. **R3, `OrderDetails.tsx`.** The pill `Text` becomes three lines:
   ```tsx
             <Text style={[styles.whiteText, styles.sharedText]} numberOfLines={1}>
               {t('Shared by {name}', { name: shared.sharedBy })}
             </Text>
   ```
   Answer 1 (b), shared orders only. In the `OrderDetails` component, right after the two-line
   `const hasDelayedTicketDelivery = …;` and before `if (isLoading || !orderDetails)` (hooks run before that return),
   add:
   ```tsx
     // A shared order bottom-aligns its row: the count sits level with the "Shared by" pill.
     const rowStyle = useSharedOrder() ? [styles.row, styles.rowShared] : styles.row;
   ```
   Change all five `<View style={styles.row}>` to `<View style={rowStyle}>`. Leave `styles.row` as it is and add,
   right after its block, `rowShared: { alignItems: 'flex-end', gap: 8 },` on one line. The file ends at 272 lines.
9. **R4, `OrderHeader.tsx`.** In `SharedByPill`, `<Spacer spacing={4} />` becomes `<Spacer spacing={6} />`. In
   `styles.sharedText`, `fontSize: Theme.fonts.fontSize.caption,` becomes `fontSize: Theme.fonts.fontSize.overline,`
   followed by `lineHeight: 15,`.

The files are CRLF in the working tree (`core.autocrlf=true`); keep their line endings.

## Tests (binding names)
`__tests__/shareInviteLayout.test.tsx`, written by the main agent before you start; do not edit it. Its three tests,
each with the mutations that must turn it red (the planning dry run saw each turn exactly its own test red):
- `I2, I3: every page view opens with the tickets image and the share title` — the title ternary back; no
  `ticketsImage` on the page.
- `I4: the guest sign-in sheet shows the sign-in picture over a bold 18/22 prompt` — `signInImage` pointing at
  `profile_3d.png`; `lineHeight: 22` removed.
- `I5: the notices and "Almost there" show the 40 outline warning icon` — `icon={undefined}` in `ShareInviteNotice`;
  `AlmostThereSheet` rendering `<BottomSheet` instead of `<ShareInviteNotice`.

Its text:
```tsx
import React from 'react';
import { Image, StyleSheet, Text } from 'react-native';
import { act, create } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

import ShareInviteScreen from '../src/screens/ShareInvite/ShareInviteScreen';
import { useShareInvite } from '../src/screens/ShareInvite/useShareInvite';
import { Theme } from '@theme';
import type { InviteState, ShareInvite } from '../src/types/ticketShares';

const mockIcon = jest.fn();

jest.mock('@transifex/react', () => ({ useT: () => (text: string) => text }));
jest.mock('@store', () => ({
  useAuthStore: (select: (state: { login: () => Promise<boolean> }) => unknown) =>
    select({ login: () => Promise.resolve(false) }),
}));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ addListener: () => () => undefined, goBack: () => undefined }),
  CommonActions: { navigate: () => ({}), reset: () => ({}) },
}));
jest.mock('@gorhom/bottom-sheet', () => ({
  BottomSheetModalProvider: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('react-native-portalize', () => ({ Host: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('lottie-react-native', () => () => null);
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('react-native-svg', () => ({ __esModule: true, default: 'Svg', Path: 'Path' }));
jest.mock('@components/icons', () => ({
  MoreIcons: (props: { name: string; size: number }) => {
    mockIcon(props);
    return null;
  },
}));
// Every sheet renders at once as a 'Sheet' node with its title, its icon and its content.
jest.mock('@components/BottomSheet', () => {
  const { createElement, forwardRef } = jest.requireActual('react');
  return {
    __esModule: true,
    default: forwardRef(
      (props: { title?: string; icon?: React.ReactNode; children?: React.ReactNode }, _ref: unknown) =>
        createElement('Sheet', { title: props.title }, props.icon ?? null, props.children),
    ),
  };
});
jest.mock('@components/errorHandling/ErrorScreen', () => () => null);
jest.mock('@components/LoaderOverlay', () => () => null);
jest.mock('../src/screens/LinkOrder/LinkOrderBackground', () => () => null);
jest.mock('../src/screens/ShareInvite/ShareInviteCard', () => () => null);
jest.mock('../src/screens/ShareInvite/useShareInvite', () => ({
  useShareInvite: jest.fn(),
  useShareSignOut: () => ({ signingOut: false, signOut: () => undefined }),
}));
jest.mock('../src/helpers/navigationTracking', () => ({ navigationRef: { isReady: () => false } }));
jest.mock('../src/navigation/sharedOrderState', () => ({ buildOpenSharedOrderState: () => ({}) }));
jest.mock('../src/store/useShareInviteStore', () => ({
  useShareInviteStore: { getState: () => ({ clearToken: () => undefined }) },
}));
// Each button renders its label as Text.
jest.mock('@components/buttons', () => {
  const { createElement } = jest.requireActual('react');
  const { Text: MockText } = jest.requireActual('react-native');
  return {
    PrimaryButton: (props: { primaryLabel: string }) => createElement(MockText, null, props.primaryLabel),
  };
});
jest.mock('@components/buttons/SecondaryButton', () => {
  const { createElement } = jest.requireActual('react');
  const { Text: MockText } = jest.requireActual('react-native');
  return (props: { label: string }) => createElement(MockText, null, props.label);
});

const PROMPT = 'Sign in or create an account to accept the tickets.';

const invite = (state: InviteState): ShareInvite => ({
  state,
  senderName: 'Maria P.',
  event: null,
  ticketCount: 2,
  inviteKey: 'key',
  me: 'me@example.com',
  maskedEmail: 'g***@example.com',
});

/** The mocks render sheets and SVGs as plain host nodes, typed here as strings. */
const typeOf = (node: ReactTestInstance): unknown => node.type;

const textOf = (node: ReactTestInstance) => [node.props.children].flat().join('');

const texts = (node: ReactTestInstance) => node.findAll((item) => item.type === Text);

/** The file name of every image under `node`. */
const imageFiles = (node: ReactTestInstance) =>
  node.findAll((item) => item.type === Image).map((item) => String(item.props.source?.testUri).split(/[\\/]/).pop());

const sheetWith = (root: ReactTestInstance, match: (sheet: ReactTestInstance) => boolean) =>
  root.find((node) => typeOf(node) === 'Sheet' && match(node));

/** Renders the screen for one invite state, hands the root to `read`, and unmounts. */
const readScreen = <T,>(state: InviteState, read: (root: ReactTestInstance) => T): T => {
  (useShareInvite as jest.Mock).mockReturnValue({
    phase: 'ready',
    invite: invite(state),
    accepting: false,
    acceptError: false,
    reload: () => undefined,
    accept: () => Promise.resolve(null),
  });
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(<ShareInviteScreen />);
  });
  try {
    return read(renderer!.root);
  } finally {
    act(() => renderer!.unmount());
  }
};

beforeEach(() => {
  mockIcon.mockClear();
});

test('I2, I3: every page view opens with the tickets image and the share title', () => {
  const states: InviteState[] = ['guest', 'canAccept', 'otherAccount'];
  for (const state of states) {
    const page = readScreen(state, (root) => ({ files: imageFiles(root), titles: texts(root).map(textOf) }));
    expect(page.files).toContain('orders_3d.png');
    expect(page.titles).toContain('Tickets shared with you');
    expect(page.titles).not.toContain('Tickets waiting for you');
  }
});

test('I4: the guest sign-in sheet shows the sign-in picture over a bold 18/22 prompt', () => {
  const sheet = readScreen('guest', (root) => {
    const node = sheetWith(root, (item) => texts(item).some((text) => textOf(text) === PROMPT));
    const prompt = texts(node).find((text) => textOf(text) === PROMPT)!;
    return { files: imageFiles(node), style: StyleSheet.flatten(prompt.props.style) };
  });
  expect(sheet.files).toEqual(['login_3d.png']);
  expect([sheet.style.fontFamily, sheet.style.fontSize, sheet.style.lineHeight]).toEqual([
    Theme.fonts.fontFamily.extrabold,
    18,
    22,
  ]);
});

test('I5: the notices and "Almost there" show the 40 outline warning icon', () => {
  const icons = (state: InviteState, title: string) =>
    readScreen(state, (root) =>
      sheetWith(root, (item) => item.props.title === title)
        .findAll((node) => typeOf(node) === 'Svg')
        .map((node) => node.props.width),
    );
  expect(icons('owner', 'This link is for someone else')).toEqual([40]);
  expect(icons('otherAccount', 'Almost there')).toEqual([40]);
  expect(mockIcon.mock.calls.map(([props]) => props.name)).not.toContain('warning-sign');
});
```

## Done when
From the repo root (Git Bash): `MSYS_NO_PATHCONV=1 npx jest --ci __tests__/shareInviteLayout.test.tsx
--testPathIgnorePatterns /build/` prints `Tests: 3 passed, 3 total`. At HEAD it prints `Tests: 3 failed, 3 total`.
Then, once, the plan's block 3 and block 4 lines (quoted verbatim in the plan's `### Acceptance`), each exiting 0;
they are the wiring the gate runs, for example:
`rg -U -q "<ShareInviteNotice\s+ref=\{ref\}\s+title=\{t\('Almost there'\)\}" src/screens/ShareInvite/ShareInviteScreen.tsx`.

## Constraints and traps
- `ShareInviteScreen.tsx` must end at 400 lines or fewer after Prettier (394 in the dry run). Do not reflow other
  code to make room.
- Never run `prettier --write` on `OrderDetails.tsx` (not clean at HEAD). For the other four files, `npx prettier
  --check --end-of-line auto <file>` must pass (→ knowledge:concerns/prettier-crlf-windows.md).
- ESLint: `OrderDetails.tsx` keeps its 6 `no-inline-styles` warnings and `OrderHeader.tsx` its 1; add none.
- Do not touch `BottomSheet.tsx`: about 40 sheets use it (its 4dp icon-to-title gap stays).
- No new text: every string above exists today. No Transifex push.
- `PLAN-share-tickets` acceptance lines read these files (`<ShareInviteNotice`, `<ShareInviteCard`, `useShareInvite(`,
  no `@react-navigation` in `ShareInviteNotice.tsx`, `useSharedOrder(` in `OrderDetails.tsx`): keep them true. Its
  tsc and ESLint caps too: no tsc line in `OrderDetails.tsx`, at most 7 in `OrderHeader.tsx` (4 today), no ESLint
  error in either.
- The `OrderDetails` component is 106 lines at HEAD, over the 50-line rule; the plan does not refactor it. It gains
  only step 8's comment and `rowStyle` line.
- Never silence a check: no `eslint-disable`, file-level `/* eslint … */` comment, `@ts-ignore`, `@ts-expect-error` or
  `@ts-nocheck` in any file you own (none has any `eslint` or `@ts-` comment at HEAD). Block 4's last line fails on
  one. `PLAN-share-tickets.md:297-298` fail on the `eslint-disable` and `@ts-` forms in `src/screens/ShareInvite` and
  in any tracked file changed since `4dd29485` (the new icon only once staged).
- The Rule 5 preamble applies: no staging, no commits, no plan edits, one narrowly-scoped check.

## Report
Files changed; the Done-when command's verbatim summary line and the block 3-4 results; one `Red proof` line per test
(the red line its mutation produced and the green line after the revert); the final line count of
`ShareInviteScreen.tsx`; assumptions; mistakes and how you corrected them; anything unresolved.
