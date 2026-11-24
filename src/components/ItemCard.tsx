import React, { ReactNode } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { Theme } from '@theme';

interface ItemCardProps {
  isCancelled: boolean;
  isPending: boolean;
  isDelayed?: boolean;
  isHighlighted?: boolean;
  minHeight?: number;
  onLayout?: (e: LayoutChangeEvent) => void;
  children: ReactNode;
}

/**
 * Shared card container component for tickets and products
 * Provides consistent styling across all item types
 */
const ItemCard = ({
  children,
  isCancelled,
  isPending,
  isDelayed,
  isHighlighted,
  minHeight,
  onLayout,
}: ItemCardProps) => {
  return (
    <View
      onLayout={onLayout}
      style={[
        styles.cardContainer,
        isCancelled && styles.cancelledContainer,
        isPending && styles.pendingContainer,
        isDelayed && !isPending && !isCancelled && styles.delayedContainer,
        isHighlighted && styles.highlightedContainer,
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
  highlightedContainer: {
    borderColor: Theme.colors.oceanBlue[500],
    borderWidth: 1,
  },
});

export default ItemCard;
