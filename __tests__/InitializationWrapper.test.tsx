import React, { useContext } from 'react';
import { Animated } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import InitializationWrapper, { SplashContext } from '../InitializationWrapper';

type SplashProps = { onReady: () => void; onAnimationFinish: () => void };
type Splash = React.ContextType<typeof SplashContext>;

const mockSplash: { props?: SplashProps } = {};

jest.mock('@intercom/intercom-react-native', () => ({
  __esModule: true,
  default: {
    logout: () => Promise.resolve(),
    loginUnidentifiedUser: () => Promise.resolve(),
    loginUserWithUserAttributes: () => Promise.resolve(),
    updateUser: () => Promise.resolve(),
  },
}));
jest.mock('react-native-bootsplash', () => ({ __esModule: true, default: { hide: () => Promise.resolve() } }));
jest.mock('lottie-react-native', () => 'LottieView');
jest.mock('@store', () => ({ useUserStore: () => ({ selectedLanguage: 'en', user: null }) }));
jest.mock('@utils/localizationUtils', () => ({ getUserLocale: () => 'en' }));
// The real splash plays a Lottie; the test drives its onAnimationFinish callback directly.
jest.mock('@screens/SplashScreen', () => {
  const { forwardRef } = jest.requireActual<typeof import('react')>('react');
  return {
    __esModule: true,
    default: forwardRef((props: SplashProps, _ref) => {
      mockSplash.props = props;
      return null;
    }),
  };
});

const roots: renderer.ReactTestRenderer[] = [];

const mountWrapper = (): Splash => {
  let splash: Splash | undefined;
  const Content = () => {
    splash = useContext(SplashContext);
    return null;
  };
  act(() => {
    roots.push(
      renderer.create(
        <InitializationWrapper>
          <Content />
        </InitializationWrapper>,
      ),
    );
  });
  return splash as Splash;
};

describe('InitializationWrapper splash fade', () => {
  let timing: jest.SpyInstance;

  beforeEach(() => {
    mockSplash.props = undefined;
    // Only whether the fade starts matters; a running animation would update state after the test ends.
    const animation = { start: jest.fn(), stop: jest.fn(), reset: jest.fn() };
    timing = jest.spyOn(Animated, 'timing').mockReturnValue(animation as unknown as Animated.CompositeAnimation);
  });

  afterEach(() => {
    act(() => {
      roots.splice(0).forEach((root) => root.unmount());
    });
    timing.mockRestore();
  });

  it('fades once the splash has finished and the content is ready', () => {
    const splash = mountWrapper();
    act(() => {
      splash.onNavReady();
      mockSplash.props?.onAnimationFinish();
    });
    expect(timing).toHaveBeenCalledTimes(1);
  });

  it('does not fade when the content that reported ready has gone', () => {
    const splash = mountWrapper();
    act(() => {
      splash.onNavReady();
      splash.onNavUnready();
      mockSplash.props?.onAnimationFinish();
    });
    expect(timing).not.toHaveBeenCalled();

    act(() => {
      splash.onNavReady();
    });
    expect(timing).toHaveBeenCalledTimes(1);
  });
});
