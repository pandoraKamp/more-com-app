import React from 'react';
import renderer, { act } from 'react-test-renderer';

const mockLogScreenView = jest.fn();
let mockIsFocused = true;
let mockTitle = 'Vodafone 1+1';

jest.mock('@react-navigation/native', () => ({ useIsFocused: () => mockIsFocused }));
jest.mock('../src/hooks/useExploreTitle', () => ({ __esModule: true, default: () => mockTitle }));
jest.mock('../src/helpers/analyticsHelper', () => ({
  logAnalyticsScreenView: (...args: any[]) => mockLogScreenView(...args),
}));

import useExploreScreenView from '../src/hooks/useExploreScreenView';

const Harness = () => {
  useExploreScreenView('all');
  return null;
};

// Minimal renderHook: re-render picks up the current mock focus/title values
const renderHook = () => {
  let root: renderer.ReactTestRenderer;
  act(() => {
    root = renderer.create(<Harness />);
  });
  return {
    rerender: (_?: unknown) =>
      act(() => {
        root.update(<Harness />);
      }),
  };
};

describe('useExploreScreenView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockLogScreenView.mockClear();
    mockIsFocused = true;
    mockTitle = 'Vodafone 1+1';
  });
  afterEach(() => jest.useRealTimers());

  it('logs one screen_view with the settled header title', () => {
    mockTitle = 'Old keyword';
    const { rerender } = renderHook();
    mockTitle = 'Vodafone 1+1'; // route params applied just after focus
    rerender({});
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(mockLogScreenView).toHaveBeenCalledTimes(1);
    expect(mockLogScreenView).toHaveBeenCalledWith('ExploreScreen', { screen_title: 'Vodafone 1+1' });
  });

  it('does not log the same title twice in one visit, but logs again on the next visit', () => {
    const { rerender } = renderHook();
    act(() => {
      jest.advanceTimersByTime(500);
    });
    rerender({});
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(mockLogScreenView).toHaveBeenCalledTimes(1);

    mockIsFocused = false;
    rerender({});
    mockIsFocused = true;
    rerender({});
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(mockLogScreenView).toHaveBeenCalledTimes(2);
  });

  it('does not log when the user leaves before the title settles', () => {
    const { rerender } = renderHook();
    mockIsFocused = false;
    rerender({});
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(mockLogScreenView).not.toHaveBeenCalled();
  });
});
