import React from 'react';
import { Dimensions, FlatList, StyleSheet, Text } from 'react-native';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';

import ItemCarousel from '../src/components/ItemCarousel';

const mockDots = jest.fn();

jest.mock('@components/CarouselDots', () => ({
  __esModule: true,
  default: (props: { length: number; currentIndex: number }) => {
    mockDots(props);
    return null;
  },
}));

const DATA = ['a', 'b', 'c', 'd'];
// One page: a card (window width - 32) and the 16 gap before it
const PAGE = Dimensions.get('window').width - 16;

type Props = { initialIndex?: number; onIndexChange?: (index: number) => void };

const carousel = (props: Props) => (
  <ItemCarousel data={DATA} renderItem={(item) => <Text>{item}</Text>} keyExtractor={(item) => item} {...props} />
);

let renderer: ReactTestRenderer | undefined;

const mount = (props: Props) => {
  act(() => {
    renderer = create(carousel(props));
  });
  return renderer!.root.findByType(FlatList).props;
};

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
  mockDots.mockClear();
});

test('starts on the first item and reports it when no start is given', () => {
  const onIndexChange = jest.fn();
  const list = mount({ onIndexChange });
  expect(list.initialScrollIndex ?? 0).toBe(0);
  expect(onIndexChange).toHaveBeenLastCalledWith(0);
  expect(mockDots).toHaveBeenLastCalledWith({ length: 4, currentIndex: 0 });
});

test('starts on the given item, at its snap page, and reports it', () => {
  const onIndexChange = jest.fn();
  const list = mount({ initialIndex: 2, onIndexChange });
  expect(list.initialScrollIndex).toBe(2);
  expect(list.snapToInterval).toBe(PAGE);
  expect(list.getItemLayout(DATA, 2)).toEqual({ length: PAGE, offset: 2 * PAGE, index: 2 });
  expect(onIndexChange).toHaveBeenLastCalledWith(2);
  expect(mockDots.mock.calls[0][0]).toEqual({ length: 4, currentIndex: 0 });
  expect(mockDots).toHaveBeenLastCalledWith({ length: 4, currentIndex: 2 });
});

test('each item is one page wide with no header or separator, so laid-out items match getItemLayout', () => {
  const list = mount({});
  expect(typeof list.ListHeaderComponent).toBe('undefined');
  expect(typeof list.ItemSeparatorComponent).toBe('undefined');
  const cell = list.renderItem({ item: 'b', index: 1, separators: {} });
  expect(StyleSheet.flatten(cell.props.style)).toEqual({ width: PAGE, paddingLeft: 16 });
});

test('reads its start once: a new start on a mounted carousel moves nothing', () => {
  const onIndexChange = jest.fn();
  mount({ initialIndex: 1, onIndexChange });
  act(() => renderer!.update(carousel({ initialIndex: 3, onIndexChange })));
  expect(renderer!.root.findByType(FlatList).props.initialScrollIndex).toBe(1);
  expect(onIndexChange).toHaveBeenCalledTimes(1);
  expect(mockDots).toHaveBeenLastCalledWith({ length: 4, currentIndex: 1 });
});
