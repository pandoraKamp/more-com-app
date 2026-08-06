import Spacer from '@components/Spacer';
import React, { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { BottomSheetModal, BottomSheetScrollView, BottomSheetBackdrop, BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import BottomSheetHeader from '../MyProfile/components/BottomSheetHeader';
import { useT } from '@transifex/react';
import { Theme } from '@theme';
import { useMutation } from '@tanstack/react-query';
import { getById } from '@api';
import { useNotificationsStore } from '@store';
import { NotificationEntity } from '../../../types/notifications';
import { mapSelectedNotificationData } from '../../../mappings/getNotifications';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import FastImage from 'react-native-fast-image';
import RenderHTML from 'react-native-render-html';
import { inlineEmojiImages } from '../../../helpers/html';
import { BottomSheetRef } from '@components/BottomSheet';

type NotificatyionSheetProps = {
  notificationId: number;
  onDismiss: () => void;
};

export const NotificationSheet = forwardRef<BottomSheetRef, NotificatyionSheetProps>((props, ref) => {
  const { notificationId, onDismiss } = props;
  const t = useT();
  const { width } = Dimensions.get('window');
  const { height: screenHeight } = useWindowDimensions();
  const modalRef = useRef<BottomSheetModalMethods>(null);
  const isPresentedRef = useRef(false);
  const snapPoints = useMemo(() => ['90%'], []);
  const [scrollEnabled, setScrollEnabled] = useState(false);

  React.useImperativeHandle(ref, () => ({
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

  const {
    notificationId: userId,
    visitorNotificationId,
    selectedNotification,
    setSelectedNotification,
  } = useNotificationsStore();

  const { mutate: getSelectedNotification, isLoading } = useMutation({
    mutationFn: getById,
    onSuccess: (data: NotificationEntity) => {
      setSelectedNotification(mapSelectedNotificationData(data));
    },
    onError: (err) => {
      console.log({ err });
    },
  });

  useEffect(() => {
    if (notificationId) {
      getSelectedNotification({ userId: userId ?? visitorNotificationId, notificationId });
    }
  }, [userId, visitorNotificationId, notificationId]);

  const renderBackdrop = useCallback(
    (backdropProps: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...backdropProps} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="none" />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={modalRef}
      snapPoints={snapPoints}
      enablePanDownToClose={false}
      handleComponent={null}
      backdropComponent={renderBackdrop}
      onDismiss={() => {
        isPresentedRef.current = false;
        setScrollEnabled(false);
        onDismiss();
      }}
    >
      <View style={styles.container}>
        <BottomSheetHeader title={t('Notification')} hasBackButton={false} onClose={onDismiss} />
        {isLoading ? (
          <SkeletonContent
            containerStyle={{ width: '100%' }}
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[
              { key: 'image', width: width - 32, height: 100, borderRadius: 8 },
              { key: 'spacer1', width: 0, height: 16 },
              { key: 'title', width: 200, height: 18, borderRadius: 4 },
              { key: 'spacer2', width: 0, height: 24 },
              { key: 'body1', width: width - 32, height: 18, borderRadius: 4 },
              { key: 'spacer3', width: 0, height: 4 },
              { key: 'body2', width: width - 32, height: 18, borderRadius: 4 },
            ]}
          />
        ) : (
          <BottomSheetScrollView
            scrollEnabled={scrollEnabled}
            onContentSizeChange={(_w, h) => setScrollEnabled(h > screenHeight * 0.9)}
            showsVerticalScrollIndicator={false}
          >
            <FastImage
              source={{ uri: selectedNotification?.content?.bannerImageUrl }}
              style={[styles.image, { width: width - 32 }]}
            />
            <Spacer spacing={16} />
            <Text style={styles.title} numberOfLines={1}>
              {selectedNotification?.content?.title}
            </Text>
            <RenderHTML
              contentWidth={width - 32}
              source={{ html: inlineEmojiImages(selectedNotification?.content?.body || '') }}
              ignoredStyles={['fontSize']}
              baseStyle={{
                color: Theme.colors.darkBlue[400],
                fontFamily: Theme.fonts.fontFamily.normal,
                fontSize: 14,
              }}
              systemFonts={[Theme.fonts.fontFamily.normal]}
            />
          </BottomSheetScrollView>
        )}
      </View>
    </BottomSheetModal>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  image: {
    height: 100,
    borderRadius: 8,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
});

export default NotificationSheet;
