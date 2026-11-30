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
