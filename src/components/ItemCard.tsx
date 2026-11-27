import React, { ReactNode } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { Theme } from '@theme';

interface ItemCardProps {
  isCancelled: boolean;
  isPending: boolean;
  isDelayed?: boolean;
  /** A 1px border in this colour over the status borders: a ticket label's colour (owner, 2026-11-25). */
  labelColor?: string;
  minHeight?: number;
  onLayout?: (e: LayoutChangeEvent) => void;
  children: ReactNode;
}

/**
 * Shared card container component for tickets and products
 * Provides consistent styling across all item types
 */
const ItemCard = ({ children, isCancelled, isPending, isDelayed, labelColor, minHeight, onLayout }: ItemCardProps) => {
  return (
    <View
      onLayout={onLayout}
      style={[
        styles.cardContainer,
        isCancelled && styles.cancelledContainer,
        isPending && styles.pendingContainer,
        isDelayed && !isPending && !isCancelled && styles.delayedContainer,
        labelColor ? [styles.labelledContainer, { borderColor: labelColor }] : undefined,
        minHeight != null ? { minHeight } : undefined,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: Theme.colors.white,
  },
  cancelledContainer: {
    borderColor: Theme.colors.red[500],
    borderWidth: 1,
  },
  pendingContainer: {
    borderColor: Theme.colors.orange[500],
    borderWidth: 1,
  },
  delayedContainer: {
    borderColor: Theme.colors.purple[700],
    borderWidth: 1,
  },
  labelledContainer: { borderWidth: 1 },
});

export default ItemCard;
