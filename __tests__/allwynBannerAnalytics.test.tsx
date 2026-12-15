import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';

const mockLogBannerView = jest.fn();
const mockLogBannerClick = jest.fn();
const mockNavigate = jest.fn();
const mockSetCurrentUrl = jest.fn();
let mockIsFocused = true;
let mockBannerTop = 0; // where the banner is on screen (measureInWindow y)

jest.mock('../src/helpers/analyticsHelper', () => ({
  logBannerView: (...args: any[]) => mockLogBannerView(...args),
  logBannerClick: (...args: any[]) => mockLogBannerClick(...args),
}));
jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => mockIsFocused,
  useNavigation: () => ({ navigate: mockNavigate }),
}));
jest.mock('@store', () => ({
  useUserStore: () => ({
    selectedCountry: 'GR',
    selectedLanguage: { code: 'el' },
    setCurrentUrl: mockSetCurrentUrl,
  }),
}));
jest.mock('@transifex/react', () => ({ useT: () => (text: string) => text }));
jest.mock('@theme', () => ({ Theme: { fonts: { fontFamily: {} }, colors: { white: '#FFFFFF' } } }));
jest.mock('react-native-config', () => ({ MINI_SITE_URL: 'https://moreapp.more.com' }));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');

import AllwynBanner from '../src/screens/Home/AllwynBanner';
import { resetAllwynReelVisibility } from '../src/screens/Home/hooks/useAllwynReel';
import { buildAllwynLandingUrl } from '../src/screens/Home/helpers/allwynBannerHelpers';
import {
  ALLWYN_BANNER_NAME,
  ALLWYN_COLORS,
  ALLWYN_DESIGN_WIDTH,
  ALLWYN_SECTION_NAME,
  REEL_BASE,
  REEL_ROW,
  REEL_SPIN_DURATION,
  REEL_TAP_FEEDBACK_DURATION,
  VISIBILITY_AWAY_POLLS,
  VISIBILITY_POLL_INTERVAL,
} from '../src/constants/allwynBanner';

const BANNER_HEIGHT = 300;
const scale = Dimensions.get('window').width / ALLWYN_DESIGN_WIDTH;

// The banner and the reel window are measured with measureInWindow, which the React Native jest mock
// never answers. Every native view reports mockBannerTop instead.
// measure reports page coordinates, like a touch's pageY. measureInWindow reports window coordinates: on Android
// they leave out the status bar, so they are mockStatusBar higher than page coordinates.
let mockStatusBar = 0;
const mockMeasureInWindow = (root: renderer.ReactTestRenderer) => {
  root.root
    .findAll((node) => typeof node.instance?.measureInWindow === 'function')
    .forEach((node) => {
      node.instance.measureInWindow = (callback: (x: number, y: number, width: number, height: number) => void) =>
        callback(0, mockBannerTop - mockStatusBar, 375, BANNER_HEIGHT);
      node.instance.measure = (
        callback: (x: number, y: number, width: number, height: number, pageX: number, pageY: number) => void,
      ) => callback(0, 0, 375, BANNER_HEIGHT, 0, mockBannerTop);
    });
};

const render = (isLoading = false) => {
  let root: renderer.ReactTestRenderer;
  act(() => {
    root = renderer.create(<AllwynBanner isLoading={isLoading} />);
  });
  mockMeasureInWindow(root!);
  return root!;
};

// The selected feeling's pills are teal (every copy of it in the reel); null when no feeling is selected
const selectedFeelingText = (root: renderer.ReactTestRenderer): string | null => {
  const pills = root.root.findAll(
    (node) =>
      (node.type as string) === 'View' && StyleSheet.flatten(node.props.style)?.backgroundColor === ALLWYN_COLORS.teal,
  );
  return pills[0]?.findAll((node) => typeof node.props.children === 'string')[0]?.props.children ?? null;
};
const hasSelectedFeeling = (root: renderer.ReactTestRenderer) => selectedFeelingText(root) != null;

// The banner reports its layout (onLayout), which checks right away whether it is on screen
const layOut = (root: renderer.ReactTestRenderer) => {
  const banner = root.root.find((node) => typeof node.type === 'string' && typeof node.props.onLayout === 'function');
  act(() => banner.props.onLayout({ nativeEvent: { layout: {} } }));
};

// A touch at y px in the window, as PanResponder reads it
const touchAt = (y: number) => {
  const touch = {
    touchActive: true,
    startPageX: 100,
    startPageY: y,
    startTimeStamp: 1,
    currentPageX: 100,
    currentPageY: y,
    currentTimeStamp: 1,
    previousPageX: 100,
    previousPageY: y,
    previousTimeStamp: 1,
  };
  return {
    nativeEvent: {},
    touchHistory: { numberActiveTouches: 1, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: 1, touchBank: [touch] },
  };
};

// Taps a reel row: 0 is the selected feeling, 1 the one below it (the reel window is measured at mockBannerTop)
const tapRow = (root: renderer.ReactTestRenderer, row: number) => {
  const reelWindow = root.root.find((node) => typeof node.props.onResponderRelease === 'function');
  const event = touchAt(mockBannerTop + (REEL_BASE + REEL_ROW * row + REEL_ROW / 2) * scale);
  act(() => {
    reelWindow.props.onResponderGrant(event);
    reelWindow.props.onResponderRelease(event);
  });
  act(() => {
    jest.advanceTimersByTime(REEL_TAP_FEEDBACK_DURATION);
  });
};

describe('AllwynBanner analytics', () => {
  let root: renderer.ReactTestRenderer | null = null;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    resetAllwynReelVisibility();
    mockStatusBar = 0;
    mockIsFocused = true;
    mockBannerTop = 0;
  });
  afterEach(() => {
    act(() => root?.unmount());
    root = null;
    jest.useRealTimers();
  });

  describe('banner_view', () => {
    it('is logged when the banner comes into view on Home', () => {
      mockBannerTop = 5000; // below the screen
      root = render();
      act(() => {
        jest.advanceTimersByTime(VISIBILITY_POLL_INTERVAL * 2);
      });
      expect(mockLogBannerView).not.toHaveBeenCalled();

      mockBannerTop = 0; // scrolled into view
      act(() => {
        jest.advanceTimersByTime(VISIBILITY_POLL_INTERVAL);
      });
      expect(mockLogBannerView).toHaveBeenCalledTimes(1);
      expect(mockLogBannerView).toHaveBeenCalledWith(ALLWYN_BANNER_NAME, ALLWYN_SECTION_NAME, 0);
    });

    it('is logged once while the banner stays in view', () => {
      root = render();
      act(() => {
        jest.advanceTimersByTime(VISIBILITY_POLL_INTERVAL * 20);
      });
      expect(mockLogBannerView).toHaveBeenCalledTimes(1);
    });

    it('is not logged while Home is not the focused screen', () => {
      mockIsFocused = false;
      root = render();
      act(() => {
        jest.advanceTimersByTime(VISIBILITY_POLL_INTERVAL * 2);
      });
      expect(mockLogBannerView).not.toHaveBeenCalled();
    });

    it('is not logged while Home is loading (the banner is hidden)', () => {
      root = render(true);
      act(() => {
        jest.advanceTimersByTime(VISIBILITY_POLL_INTERVAL * 2);
      });
      expect(mockLogBannerView).not.toHaveBeenCalled();
    });
  });

  // banner_view is logged together with the reel's spin, so it counts the spins
  describe('reel spin', () => {
    const poll = (times = 1) =>
      act(() => {
        jest.advanceTimersByTime(VISIBILITY_POLL_INTERVAL * times);
      });

    it('does not spin again when the banner remounts while it is on screen', () => {
      root = render();
      poll(2);
      act(() => root?.unmount());
      root = render();
      poll(4);
      expect(mockLogBannerView).toHaveBeenCalledTimes(1);
    });

    it('does not spin again when Home goes back to loading for a moment', () => {
      root = render();
      poll(2);
      act(() => root?.update(<AllwynBanner isLoading={true} />));
      act(() => root?.update(<AllwynBanner isLoading={false} />));
      mockMeasureInWindow(root!);
      poll(4);
      expect(mockLogBannerView).toHaveBeenCalledTimes(1);
    });

    it('does not spin again after a single off-screen reading (layout settling)', () => {
      root = render();
      poll(2);
      mockBannerTop = 5000;
      poll(1);
      mockBannerTop = 0;
      poll(4);
      expect(mockLogBannerView).toHaveBeenCalledTimes(1);
    });

    it('waits for its first spin with no feeling selected, and spins as soon as it is laid out on screen', () => {
      root = render();
      expect(hasSelectedFeeling(root)).toBe(false);

      layOut(root);
      expect(mockLogBannerView).toHaveBeenCalledTimes(1); // spun without waiting for the next check
      expect(hasSelectedFeeling(root)).toBe(false); // still spinning

      act(() => {
        jest.advanceTimersByTime(REEL_SPIN_DURATION + 100);
      });
      expect(selectedFeelingText(root)).toBe('curiosity');
    });

    it('shows the selected feeling straight away when it remounts on screen (no spin)', () => {
      root = render();
      layOut(root);
      act(() => {
        jest.advanceTimersByTime(REEL_SPIN_DURATION + 100);
      });
      act(() => root?.unmount());

      root = render();
      expect(selectedFeelingText(root)).toBe('curiosity');
      poll(4);
      expect(mockLogBannerView).toHaveBeenCalledTimes(1);
    });

    it('gets ready for the next spin (no feeling selected) once it has been off screen', () => {
      root = render();
      layOut(root);
      act(() => {
        jest.advanceTimersByTime(REEL_SPIN_DURATION + 100);
      });
      expect(hasSelectedFeeling(root)).toBe(true);

      mockBannerTop = 5000;
      poll(VISIBILITY_AWAY_POLLS);
      expect(hasSelectedFeeling(root)).toBe(false);
    });

    it('spins again when the banner is scrolled off screen and back', () => {
      root = render();
      poll(2);
      mockBannerTop = 5000;
      poll(VISIBILITY_AWAY_POLLS);
      mockBannerTop = 0;
      poll(2);
      expect(mockLogBannerView).toHaveBeenCalledTimes(2);
    });
  });

  describe('banner_click', () => {
    it('is logged with the landing page of the selected feeling when it is tapped', () => {
      mockBannerTop = 5000; // off screen, so the reel doesn't spin during the tap
      root = render();
      tapRow(root, 0);

      const url = 'https://moreapp.more.com/gr-el/tickets/feel-it-all/#feel-curiosity';
      expect(mockLogBannerClick).toHaveBeenCalledTimes(1);
      expect(mockLogBannerClick).toHaveBeenCalledWith(ALLWYN_BANNER_NAME, ALLWYN_SECTION_NAME, url);
      expect(mockSetCurrentUrl).toHaveBeenCalledWith(url);
      expect(mockNavigate).toHaveBeenCalledTimes(1);
    });

    it('opens the tapped feeling on Android too, where window coordinates leave out the status bar', () => {
      mockBannerTop = 5000;
      mockStatusBar = 48; // about one row of the reel on a phone
      root = render();
      tapRow(root, 0);

      expect(mockLogBannerClick).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledTimes(1);
    });

    it('is not logged when a feeling below is tapped (it only moves to the middle)', () => {
      mockBannerTop = 5000;
      root = render();
      tapRow(root, 1);

      expect(mockLogBannerClick).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });
});

describe('AllwynBanner landing links', () => {
  it('opens the feel-it-all section of each feeling', () => {
    expect([0, 1, 2, 3].map((feelingIndex) => buildAllwynLandingUrl('GR', 'el', feelingIndex))).toEqual([
      'https://moreapp.more.com/gr-el/tickets/feel-it-all/#feel-curiosity',
      'https://moreapp.more.com/gr-el/tickets/feel-it-all/#feel-anticipation',
      'https://moreapp.more.com/gr-el/tickets/feel-it-all/#feel-joy',
      'https://moreapp.more.com/gr-el/tickets/feel-it-all/#feel-surprise',
    ]);
  });
});
