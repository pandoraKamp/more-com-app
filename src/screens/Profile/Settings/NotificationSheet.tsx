import Spacer from '@components/Spacer';
import React, { forwardRef, useEffect, useState } from 'react';
import { Dimensions, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import BottomSheetHeader from '../MyProfile/components/BottomSheetHeader';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Theme } from '@theme';
import { useMutation } from '@tanstack/react-query';
import { getById } from '@api';
import { useNotificationsStore } from '@store';
import { NotificationEntity } from '../../../types/notifications';
import { mapSelectedNotificationData } from '../../../mappings/getNotifications';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import FastImage from 'react-native-fast-image';
import RenderHTML from 'react-native-render-html';
import { PrimaryButton } from '@components/buttons';
import { inlineEmojiImages } from '../../../helpers/html';

type NotificatyionSheetProps = {
  notificationId: number;
  onDismiss: () => void;
};

const placeholderImage = require('../../../../assets/images/placeholder.png');

export const NotificationSheet = forwardRef<ActionSheetRef, NotificatyionSheetProps>((props, ref) => {
  const { notificationId, onDismiss } = props;
  const t = useT();
  const insets = useSafeAreaInsets();
  const { height: screenHeight, width } = Dimensions.get('window');
  // const extraHeight = Platform.OS === 'ios' ? top + bottom : 16;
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

  return (
    <ActionSheet
      ref={ref}
      gestureEnabled={false}
      indicatorStyle={styles.indicator}
      closable={false}
      keyboardHandlerEnabled={false}
      safeAreaInsets={{ top: insets?.top, left: 0, right: 0, bottom: 0 }}
    >
      <View style={[{ paddingHorizontal: 16, height: '100%' }]}>
        <BottomSheetHeader title={t('Notification')} hasBackButton={false} onClose={onDismiss} />
        {isLoading ? (
          <SkeletonContent
            containerStyle={{ width: '100%' }}
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[
              { key: 'image', width: width - 32, height: 195, borderRadius: 8 },
              { key: 'spacer1', width: 0, height: 16, borderRadius: 8 },
              { key: 'title', width: 200, height: 18, borderRadius: 4 },
              { key: 'spacer2', width: 0, height: 24, borderRadius: 8 },
              { key: 'body1', width: width - 32, height: 18, borderRadius: 4 },
              { key: 'spacer3', width: 0, height: 4, borderRadius: 8 },
              { key: 'body2', width: width - 32, height: 18, borderRadius: 4 },
              { key: 'spacer4', width: 0, height: 4, borderRadius: 8 },
              { key: 'body3', width: width - 32, height: 18, borderRadius: 4 },
              { key: 'spacer5', width: 0, height: 4, borderRadius: 8 },
              { key: 'body4', width: width - 32, height: 18, borderRadius: 4 },
              { key: 'spacer6', width: 0, height: 4, borderRadius: 8 },
              { key: 'body5', width: width - 32, height: 18, borderRadius: 4 },
            ]}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            <View>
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
            </View>
            {/* <View>
              <PrimaryButton primaryLabel={selectedNotification?.content?.buttonText} onPress={() => {}} />
              <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
            </View> */}
          </ScrollView>
        )}
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  indicator: {
    backgroundColor: 'white',
  },
  container: { flexGrow: 1, justifyContent: 'space-between' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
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
