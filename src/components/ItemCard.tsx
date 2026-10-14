import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Theme } from '@theme';

interface ItemCardProps {
  isCancelled: boolean;
  isPending: boolean;
  isDelayed?: boolean;
  children: ReactNode;
}

/**
 * Shared card container component for tickets and products
 * Provides consistent styling across all item types
 */
const ItemCard = ({ children, isCancelled, isPending, isDelayed }: ItemCardProps) => {
  return (
    <View
      style={[
        styles.cardContainer,
        isCancelled && styles.cancelledContainer,
        isPending && styles.pendingContainer,
        isDelayed && !isPending && !isCancelled && styles.delayedContainer,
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
});

export default ItemCard;
