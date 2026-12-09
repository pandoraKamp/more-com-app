import React from 'react';
import renderer, { act, ReactTestRenderer } from 'react-test-renderer';

import useSearchAnalytics from '../src/hooks/useSearchAnalytics';

const mockLogEvent = jest.fn();
jest.mock('../src/helpers/analyticsHelper', () => ({
  logEvent: (...args: unknown[]) => mockLogEvent(...args),
}));

let api: ReturnType<typeof useSearchAnalytics>;
const Host = () => {
  api = useSearchAnalytics();
  return null;
};

const mount = () => {
  let tree: ReactTestRenderer;
  act(() => {
    tree = renderer.create(<Host />);
  });
  return tree!;
};

describe('useSearchAnalytics', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockLogEvent.mockClear();
  });
  afterEach(() => jest.useRealTimers());

  it('logs only the final query once typing pauses settle', () => {
    mount();
    act(() => {
      api.trackSearchResults('San', 10);
      jest.advanceTimersByTime(600);
      api.trackSearchResults('Sand', 6);
      jest.advanceTimersByTime(600);
      api.trackSearchResults('Sanda cla', 2);
    });
    expect(mockLogEvent).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(mockLogEvent).toHaveBeenCalledTimes(1);
    expect(mockLogEvent).toHaveBeenCalledWith('search_event', { query: 'Sanda cla', results_count: 2 });
  });

  it('logs immediately on flush (result tapped) and not again when the timer would fire', () => {
    mount();
    act(() => {
      api.trackSearchResults('Megadeth', 3);
      api.flushSearch();
      jest.advanceTimersByTime(5000);
    });
    expect(mockLogEvent).toHaveBeenCalledTimes(1);
    expect(mockLogEvent).toHaveBeenCalledWith('search_event', { query: 'Megadeth', results_count: 3 });
  });

  it('does not log the same query twice in a row (case/space-insensitive)', () => {
    mount();
    act(() => {
      api.trackSearchResults('Megadeth', 3);
      jest.advanceTimersByTime(2000);
      api.trackSearchResults(' megadeth ', 3);
      jest.advanceTimersByTime(2000);
    });
    expect(mockLogEvent).toHaveBeenCalledTimes(1);
  });

  it('drops an abandoned search when the input is cleared', () => {
    mount();
    act(() => {
      api.trackSearchResults('Gri', 4);
      api.cancelPendingSearch();
      jest.advanceTimersByTime(5000);
    });
    expect(mockLogEvent).not.toHaveBeenCalled();
  });

  it('logs a pending search when the screen unmounts', () => {
    const tree = mount();
    act(() => {
      api.trackSearchResults('Grinch', 1);
    });
    act(() => {
      tree.unmount();
    });
    expect(mockLogEvent).toHaveBeenCalledWith('search_event', { query: 'Grinch', results_count: 1 });
  });
});
