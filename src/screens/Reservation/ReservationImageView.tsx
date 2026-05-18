import React from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Config from 'react-native-config';
import FastImage from 'react-native-fast-image';
import { Zoomable } from '@likashefqet/react-native-image-zoom';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import type { StoreProduct } from '../../types/reservation';

interface ReservationImageViewProps {
  item: StoreProduct;
  onClose: () => void;
}

const ReservationImageView = ({ item, onClose }: ReservationImageViewProps) => {
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();

  return (
    <Modal style={{ backgroundColor: Theme.colors.white }} visible statusBarTranslucent animationType="slide">
      <GestureHandlerRootView style={styles.container}>
        <Zoomable isDoubleTapEnabled style={styles.zoomable}>
          <FastImage
            source={{ uri: `${Config.BASE_URL_HOME_API}${item.images[0]?.imageUrl}` }}
            style={{ width, height: width }}
          />
        </Zoomable>
        <Pressable style={[styles.closeButton, { top: top + 16 }]} onPress={onClose}>
          <MoreIcons name={'cross'} size={24} />
        </Pressable>
      </GestureHandlerRootView>
    </Modal>
  );
};

export default ReservationImageView;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  zoomable: {
    flex: 1,
    justifyContent: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: 16,
    zIndex: 10,
  },
});
