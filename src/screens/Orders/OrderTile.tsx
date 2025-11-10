import React from 'react';
import { StyleSheet, Text, Pressable } from 'react-native';

import { Theme } from '@theme';

type OrderTileProps = {
  title: string;
  isSelected: boolean;
  onPress?: () => void;
};

const OrderTile = (props: OrderTileProps) => {
  const { title, isSelected, onPress } = props;

  return (
    <Pressable
      style={isSelected ? [styles.selectedContainer, styles.tileContainer] : styles.tileContainer}
      onPress={onPress}
    >
      <Text style={isSelected ? [styles.title, styles.selectedTitle] : styles.title} numberOfLines={1}>
        {title}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tileContainer: {
    alignItems: 'center',
    flex: 1 / 2,
    paddingHorizontal: 32,
    paddingVertical: 5.5,
    borderRadius: 8,
  },
  selectedContainer: {
    backgroundColor: Theme.colors.purple[50],
  },
  selectedTitle: {
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    includeFontPadding: false,
  },
});

export default OrderTile;
