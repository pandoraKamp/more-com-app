import React, { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import { useUserStore } from '@store';
import Spacer from '@components/Spacer';

interface ItemHeaderProps {
  imageUrl: string;
  imageSize?: number;
  children: ReactNode;
}

/**
 * Shared header component for item cards (tickets, products)
 * Displays an image with associated content
 */
const ItemHeader = ({ imageUrl, imageSize = 84, children }: ItemHeaderProps) => {
  const { fontScale } = useUserStore();
  const scaledSize = imageSize * fontScale;

  return (
    <View style={styles.container}>
      <FastImage
        source={{ uri: imageUrl }}
        style={{ width: scaledSize, height: scaledSize, borderRadius: 4 }}
      />
      <Spacer spacing={8} horizontal />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default ItemHeader;
