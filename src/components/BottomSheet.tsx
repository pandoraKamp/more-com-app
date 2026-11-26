import React, { forwardRef, ReactNode, useImperativeHandle, useRef, useCallback, useState } from 'react';
import { Text, View, Image, StyleSheet, ImageSourcePropType, Platform, useWindowDimensions } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetView,
  BottomSheetScrollView,
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Spacer from '@components/Spacer';
import { Theme } from '@theme';

export type BottomSheetRef = {
  show: () => void;
  hide: () => void;
};

// Space under a sheet's last control: above the iOS home indicator, and on Android before the inset below.
const SHEET_BOTTOM_PADDING = Platform.OS === 'ios' ? 48 : 32;

/** The Android navigation bar's height: the app draws edge to edge, so a sheet adds it under its last control. */
export const useSheetBottomInset = (): number => {
  const { bottom } = useSafeAreaInsets();
  return Platform.OS === 'android' ? bottom : 0;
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
  scrollable?: boolean;
  stickyHeader?: ReactNode;
  enableDynamicSizing?: boolean;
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
    enableDynamicSizing = true,
    scrollable = false,
    stickyHeader,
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
  const { height: screenHeight } = useWindowDimensions();
  const maxHeight = screenHeight - 64;
  const bottomInset = useSheetBottomInset();
  const bottomPadding = { paddingBottom: SHEET_BOTTOM_PADDING + bottomInset };
  const [scrollEnabled, setScrollEnabled] = useState(false);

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
      enableDynamicSizing={enableDynamicSizing}
      maxDynamicContentSize={maxHeight}
      snapPoints={enableDynamicSizing ? undefined : [maxHeight]}
      enableOverDrag={false}
      enablePanDownToClose={canClose}
      backdropComponent={renderBackdrop}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      onChange={(index) => {
        if (index > 0) modalRef.current?.snapToIndex(0);
      }}
      onDismiss={() => {
        isPresentedRef.current = false;
        setScrollEnabled(false);
        onClose?.();
      }}
      handleComponent={null}
    >
      {scrollable ? (
        // BottomSheetScrollView must be the direct modal child for enableDynamicSizing to measure content correctly.
        // Title is placed as the first item with stickyHeaderIndices to keep it pinned.
        <BottomSheetScrollView
          scrollEnabled={scrollEnabled}
          onContentSizeChange={(_w, h) => setScrollEnabled(h > maxHeight)}
          contentContainerStyle={StyleSheet.flatten([
            styles.container,
            styles.containerScrollable,
            isCentered && styles.containerCentered,
            bottomPadding,
          ])}
          bounces={false}
          stickyHeaderIndices={title || stickyHeader ? [0] : undefined}
        >
          {title || stickyHeader ? (
            <View style={styles.stickyTitle}>
              {title ? <Text style={[styles.title, isCentered && styles.titleCenter]}>{title}</Text> : null}
              {stickyHeader ?? null}
            </View>
          ) : null}
          {hasTopElement ? (
            <>
              {icon ?? <Image source={image!} resizeMode="contain" style={{ width: imageSize, height: imageSize }} />}
              <Spacer spacing={4} />
            </>
          ) : null}
          {children}
        </BottomSheetScrollView>
      ) : (
        <BottomSheetView
          style={StyleSheet.flatten([styles.container, isCentered && styles.containerCentered, bottomPadding])}
        >
          {hasTopElement ? (
            <>
              {icon ?? <Image source={image!} resizeMode="contain" style={{ width: imageSize, height: imageSize }} />}
              <Spacer spacing={4} />
            </>
          ) : null}
          {title ? <Text style={[styles.title, isCentered && styles.titleCenter]}>{title}</Text> : null}
          {children}
        </BottomSheetView>
      )}
    </BottomSheetModal>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 24,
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
  containerScrollable: {
    paddingTop: 0,
  },
  stickyTitle: {
    backgroundColor: Theme.colors.white,
    paddingTop: 24,
    paddingBottom: 8,
    marginHorizontal: -16,
    paddingHorizontal: 16,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
});

export default BottomSheet;
