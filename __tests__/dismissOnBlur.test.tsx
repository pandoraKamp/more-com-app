import React, { useRef, useState, type RefObject } from 'react';
import { create, act } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import {
  NavigationContainer,
  TabRouter,
  createNavigationContainerRef,
  createNavigatorFactory,
  useNavigationBuilder,
} from '@react-navigation/native';
import type { ParamListBase } from '@react-navigation/native';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

import { useDismissOnBlur } from '../src/screens/OrderDetails/hooks/useDismissOnBlur';

type NavigatorProps = { children: React.ReactNode; initialRouteName?: string };

// A tab that renders a route once it has been focused and keeps it mounted, as lazy bottom tabs do.
const TabNavigator = ({ children, initialRouteName }: NavigatorProps) => {
  const { state, descriptors, NavigationContent } = useNavigationBuilder(TabRouter, { children, initialRouteName });
  const visited = useRef(new Set<string>());
  visited.current.add(state.routes[state.index].key);
  return (
    <NavigationContent>
      {state.routes
        .filter((route) => visited.current.has(route.key))
        .map((route) => (
          <React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>
        ))}
    </NavigationContent>
  );
};

const Tabs = createNavigatorFactory(TabNavigator)();

const dismiss = jest.fn();
const sheetRef = { current: { dismiss } } as unknown as RefObject<BottomSheetModalMethods | null>;
let openAtMount = false;
let setOpen: (open: boolean) => void = () => undefined;

const OrderDetails = () => {
  const [open, setOpenState] = useState(openAtMount);
  setOpen = setOpenState;
  useDismissOnBlur(sheetRef, open);
  return null;
};
const Other = () => null;

const ref = createNavigationContainerRef<ParamListBase>();
let renderer: ReactTestRenderer | undefined;

const mount = (open: boolean) => {
  openAtMount = open;
  act(() => {
    renderer = create(
      <NavigationContainer ref={ref}>
        <Tabs.Navigator initialRouteName="OrderDetails">
          <Tabs.Screen name="OrderDetails" component={OrderDetails} />
          <Tabs.Screen name="Other" component={Other} />
        </Tabs.Navigator>
      </NavigationContainer>,
    );
  });
};

const blur = () => act(() => ref.navigate('Other'));

beforeEach(() => {
  dismiss.mockClear();
});

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
});

test('dismisses an open sheet when its screen loses focus', () => {
  mount(true);
  blur();
  expect(dismiss).toHaveBeenCalledTimes(1);
});

test('leaves a closed sheet alone when its screen loses focus', () => {
  mount(false);
  blur();
  expect(dismiss).not.toHaveBeenCalled();
});

test('reads whether the sheet is open when the screen loses focus', () => {
  mount(false);
  act(() => setOpen(true));
  blur();
  expect(dismiss).toHaveBeenCalledTimes(1);
});

test('does not dismiss a sheet that closes while its screen stays focused', () => {
  mount(true);
  act(() => setOpen(false));
  expect(dismiss).not.toHaveBeenCalled();
  blur();
  expect(dismiss).not.toHaveBeenCalled();
});
