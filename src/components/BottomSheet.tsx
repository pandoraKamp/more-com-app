import React, { forwardRef, ReactNode, useImperativeHandle, useRef, useCallback } from 'react';
import { Text, Image, StyleSheet, ImageSourcePropType, Platform } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

import Spacer from '@components/Spacer';
import { Theme } from '@theme';

export type BottomSheetRef = {
  show: () => void;
  hide: () => void;
};

type BottomSheetProps = {
  title?: string;
  titleAlign?: 'left' | 'center';
  image?: ImageSourcePropType;
  imageSize?: number;
  icon?: ReactNode;
  gestureEnabled?: boolean;
  closable?: boolean;
  closeOnTouchBackdrop?: boolean;
  id?: string;
  onClose?: () => void;
  children?: ReactNode;
};

const BottomSheet = forwardRef<BottomSheetRef, BottomSheetProps>((props, ref) => {
  const {
    title,
    titleAlign = 'left',
    image,
    imageSize = 84,
    icon,
    gestureEnabled = true,
    closable = true,
    closeOnTouchBackdrop = true,
    onClose,
    children,
  } = props;

  const modalRef = useRef<BottomSheetModalMethods>(null);
  const isPresentedRef = useRef(false);

  useImperativeHandle(ref, () => ({
    show: () => {
      isPresentedRef.current = true;
      modalRef.current?.present();
    },
    hide: () => {
      if (isPresentedRef.current) {
        isPresentedRef.current = false;
        modalRef.current?.dismiss();
      }
    },
  }));

  const isCentered = titleAlign === 'center';
  const hasTopElement = isCentered && (image || icon);
  const canClose = gestureEnabled && closable !== false;

  const renderBackdrop = useCallback(
    (backdropProps: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...backdropProps}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior={closeOnTouchBackdrop !== false ? 'close' : 'none'}
      />
    ),
    [closeOnTouchBackdrop],
  );

  return (
    <BottomSheetModal
      ref={modalRef}
      enableDynamicSizing
      enableOverDrag={false}
      enablePanDownToClose={canClose}
      backdropComponent={renderBackdrop}
      onChange={(index) => {
        if (index > 0) modalRef.current?.snapToIndex(0);
      }}
      onDismiss={() => {
        isPresentedRef.current = false;
        onClose?.();
      }}
      handleComponent={null}
    >
      <BottomSheetView style={[styles.container, isCentered && styles.containerCentered]}>
        {hasTopElement ? (
          <>
            {icon ?? (
              <Image source={image!} resizeMode="contain" style={{ width: imageSize, height: imageSize }} />
            )}
            <Spacer spacing={8} />
          </>
        ) : null}
        {title ? <Text style={[styles.title, isCentered && styles.titleCenter]}>{title}</Text> : null}
        {children}
      </BottomSheetView>
    </BottomSheetModal>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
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
