import 'react-native-gesture-handler/jestSetup';
import React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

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
  REEL_SNAP_DURATION,
  REEL_SPIN_DURATION,
  REEL_TAP_FEEDBACK_DURATION,
  VISIBILITY_AWAY_POLLS,
  VISIBILITY_POLL_INTERVAL,
} from '../src/constants/allwynBanner';

const BANNER_HEIGHT = 300;
const scale = Dimensions.get('window').width / ALLWYN_DESIGN_WIDTH;

// The banner is measured with measureInWindow (is it on screen?), which the React Native jest mock never answers.
// Every native view reports mockBannerTop instead.
const mockMeasureInWindow = (root: renderer.ReactTestRenderer) => {
  root.root
    .findAll((node) => typeof node.instance?.measureInWindow === 'function')
    .forEach((node) => {
      node.instance.measureInWindow = (callback: (x: number, y: number, width: number, height: number) => void) =>
        callback(0, mockBannerTop, 375, BANNER_HEIGHT);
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

// Taps a reel row: 0 is the selected feeling, 1 the one below it. The tap's y is relative to the reel window,
// as gesture-handler reports it. By default the press feedback runs its course (the selected feeling opens).
const tapRow = (row: number, { wait = true } = {}) => {
  const y = (REEL_BASE + REEL_ROW * row + REEL_ROW / 2) * scale;
  act(() => {
    fireGestureHandler(getByGestureTestId('allwyn-reel-tap'), [
      { state: State.BEGAN, y },
      { state: State.ACTIVE, y },
      { state: State.END, y },
    ]);
  });
  if (!wait) return;
  act(() => {
    jest.advanceTimersByTime(REEL_TAP_FEEDBACK_DURATION);
  });
};

// Drags the reel by a number of rows (positive: down, so the feelings above come to the middle)
const dragRows = (rows: number) => {
  const translationY = rows * REEL_ROW * scale;
  act(() => {
    fireGestureHandler(getByGestureTestId('allwyn-reel-pan'), [
      { state: State.BEGAN, translationY: 0 },
      { state: State.ACTIVE, translationY: 0 },
      { state: State.ACTIVE, translationY },
      { state: State.END, translationY },
    ]);
  });
};

describe('AllwynBanner analytics', () => {
  let root: renderer.ReactTestRenderer | null = null;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    resetAllwynReelVisibility();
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

  describe('reel drag', () => {
    it('brings the feeling above to the middle when dragged down one row', () => {
      mockBannerTop = 5000;
      root = render();
      tapRow(1); // anticipation to the middle (and opened)
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      expect(selectedFeelingText(root)).toBe('anticipation');

      dragRows(1);
      act(() => {
        jest.advanceTimersByTime(1000);
      });
      expect(selectedFeelingText(root)).toBe('curiosity');
    });

    it('locks the screen scroll while the reel is touched, and unlocks it after', () => {
      const onScrollLock = jest.fn();
      mockBannerTop = 5000;
      act(() => {
        root = renderer.create(<AllwynBanner isLoading={false} onScrollLock={onScrollLock} />);
      });
      dragRows(1);
      expect(onScrollLock.mock.calls).toEqual([[true], [false]]);
    });
  });

  describe('banner_click', () => {
    it('is logged with the landing page of the selected feeling when it is tapped', () => {
      mockBannerTop = 5000; // off screen, so the reel doesn't spin during the tap
      root = render();
      tapRow(0);

      const url = 'https://moreapp.more.com/gr-el/tickets/feel-it-all/#feel-curiosity';
      expect(mockLogBannerClick).toHaveBeenCalledTimes(1);
      expect(mockLogBannerClick).toHaveBeenCalledWith(ALLWYN_BANNER_NAME, ALLWYN_SECTION_NAME, url, {
        emotion: 'curiosity',
      });
      expect(mockSetCurrentUrl).toHaveBeenCalledWith(url);
      expect(mockNavigate).toHaveBeenCalledTimes(1);
    });

    it('is not logged when the reel is dragged', () => {
      mockBannerTop = 5000;
      root = render();
      dragRows(1);
      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(mockLogBannerClick).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('is logged when a feeling below is tapped, once it has scrolled to the middle (one tap)', () => {
      mockBannerTop = 5000;
      root = render();
      tapRow(1);
      expect(mockNavigate).not.toHaveBeenCalled(); // still scrolling

      act(() => {
        jest.advanceTimersByTime(REEL_SNAP_DURATION + REEL_TAP_FEEDBACK_DURATION + 100);
      });
      const url = 'https://moreapp.more.com/gr-el/tickets/feel-it-all/#feel-anticipation';
      expect(selectedFeelingText(root)).toBe('anticipation');
      expect(mockLogBannerClick).toHaveBeenCalledTimes(1);
      expect(mockLogBannerClick).toHaveBeenCalledWith(ALLWYN_BANNER_NAME, ALLWYN_SECTION_NAME, url, {
        emotion: 'anticipation',
      });
      expect(mockNavigate).toHaveBeenCalledTimes(1);
    });

    it('is not logged when the reel is touched again before the tapped feeling opens', () => {
      mockBannerTop = 5000;
      root = render();
      tapRow(1, { wait: false });
      dragRows(0); // touched again before it opens
      act(() => {
        jest.advanceTimersByTime(REEL_SNAP_DURATION + REEL_TAP_FEEDBACK_DURATION + 100);
      });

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
