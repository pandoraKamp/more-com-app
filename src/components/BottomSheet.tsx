import React, { forwardRef, ReactNode } from 'react';
import { View, Text, Image, StyleSheet, ImageSourcePropType } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';

import Spacer from '@components/Spacer';
import { Theme } from '@theme';

type BottomSheetProps = {
  title: string;
  titleAlign?: 'left' | 'center';
  /** Local image asset shown above title (centered variant) */
  image?: ImageSourcePropType;
  imageSize?: number;
  /** React element shown above title instead of image (centered variant) */
  icon?: ReactNode;
  gestureEnabled?: boolean;
  closable?: boolean;
  closeOnTouchBackdrop?: boolean;
  id?: string;
  onClose?: () => void;
  children?: ReactNode;
};

const BottomSheet = forwardRef<ActionSheetRef, BottomSheetProps>((props, ref) => {
  const {
    title,
    titleAlign = 'left',
    image,
    imageSize = 84,
    icon,
    gestureEnabled = true,
    closable,
    closeOnTouchBackdrop,
    id,
    onClose,
    children,
  } = props;

  const isCentered = titleAlign === 'center';
  const hasTopElement = isCentered && (image || icon);

  return (
    <ActionSheet
      ref={ref}
      id={id}
      gestureEnabled={gestureEnabled}
      indicatorStyle={styles.indicatorHidden}
      keyboardHandlerEnabled={false}
      closable={closable}
      closeOnTouchBackdrop={closeOnTouchBackdrop}
      onClose={onClose}
      useBottomSafeAreaPadding={false}
    >
      <View style={[styles.container, isCentered && styles.containerCentered]}>
        {hasTopElement ? (
          <>
            {icon ?? <Image source={image!} resizeMode="contain" style={{ width: imageSize, height: imageSize }} />}
            <Spacer spacing={8} />
          </>
        ) : null}
        <Text style={[styles.title, isCentered && styles.titleCenter]}>{title}</Text>
        {children}
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  indicatorHidden: {
    height: 0,
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    alignItems: 'flex-start',
  },
  containerCentered: {
    alignItems: 'center',
  },
  title: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  titleCenter: {
    textAlign: 'center',
  },
});

export default BottomSheet;
