import React from 'react';
import renderer, { act } from 'react-test-renderer';

import NoInternetScreen from '../src/screens/NoInternetScreen';
import { SplashContext } from '../InitializationWrapper';

jest.mock('lottie-react-native', () => 'LottieView');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
// The real wrapper pulls in Intercom, BootSplash and the stores; the screen only needs the context.
jest.mock('../InitializationWrapper', () => {
  const { createContext } = jest.requireActual<typeof import('react')>('react');
  return { SplashContext: createContext({ isSplashDone: false, onNavReady: () => {}, onNavUnready: () => {} }) };
});

const renderScreen = (onNavReady: () => void, onNavUnready: () => void) => {
  let root: renderer.ReactTestRenderer | undefined;
  act(() => {
    root = renderer.create(
      <SplashContext.Provider value={{ isSplashDone: false, onNavReady, onNavUnready }}>
        <NoInternetScreen />
      </SplashContext.Provider>,
    );
  });
  return root as renderer.ReactTestRenderer;
};

describe('NoInternetScreen', () => {
  it('reports ready so the splash overlay can fade', () => {
    const onNavReady = jest.fn();
    renderScreen(onNavReady, jest.fn());
    expect(onNavReady).toHaveBeenCalledTimes(1);
  });

  // On reconnect RootNavigator replaces this screen; the splash must wait for the navigator's own onReady.
  it('withdraws ready when it unmounts', () => {
    const onNavUnready = jest.fn();
    const root = renderScreen(jest.fn(), onNavUnready);
    expect(onNavUnready).not.toHaveBeenCalled();
    act(() => {
      root.unmount();
    });
    expect(onNavUnready).toHaveBeenCalledTimes(1);
  });
});
