import Spacer from '@components/Spacer';
import React, { useEffect } from 'react';
import { Dimensions, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { Theme } from '@theme';
import { useMutation } from '@tanstack/react-query';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import RenderHTML from 'react-native-render-html';
import { useRoute, RouteProp } from '@react-navigation/native';
import FastImage from 'react-native-fast-image';

import { getById } from '@api';
import { useNotificationsStore, useAuthStore } from '@store';
import { mapSelectedNotificationData } from '../../../mappings/getNotifications';
import { inlineEmojiImages } from '../../../helpers/html';

import Header from '../Header';
import Container from '@components/Container';
import { PrimaryButton } from '@components/buttons';

import { NotificationEntity } from '../../../types/notifications';
import { DEEPLINKS } from '../../../constants/routes';

type NotificationDetailsParams = {
  NotificationDetailsScreen: {
    notificationId: number;
  };
};

type NotificationDetailsRouteProp = RouteProp<NotificationDetailsParams, 'NotificationDetailsScreen'>;

const NotificationDetailsScreen = () => {
  const t = useT();
  const route = useRoute<NotificationDetailsRouteProp>();
  const { notificationId } = route.params || {};
  const { width } = Dimensions.get('window');

  const { isAuthenticated } = useAuthStore();
  const {
    notificationId: userId,
    visitorNotificationId,
    selectedNotification,
    setSelectedNotification,
    addGuestReadNotificationId,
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
      // For guests, track the read notification locally
      if (!isAuthenticated) {
        addGuestReadNotificationId(notificationId);
      }
    }
  }, [userId, visitorNotificationId, notificationId, isAuthenticated, addGuestReadNotificationId]);

  return (
    <Container containerStyle={styles.container} hasHorizontalPadding={false}>
      <View style={styles.content}>
        <Header title={t('Notification')} hasBackButton={true} />
      </View>
      {isLoading ? (
        <>
          <SkeletonContent
            containerStyle={{ width: '100%' }}
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[{ key: 'image', width: width, height: 100, borderRadius: 0 }]}
          />
          <View style={styles.content}>
            <SkeletonContent
              containerStyle={{ width: '100%' }}
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[
                { key: 'spacer1', width: 0, height: 16, borderRadius: 8 },
                { key: 'title', width: 200, height: 18, borderRadius: 4 },
                { key: 'spacer2', width: 0, height: 24, borderRadius: 8 },
                { key: 'body1', width: width, height: 18, borderRadius: 4 },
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
          </View>
        </>
      ) : (
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <FastImage source={{ uri: selectedNotification?.content?.bannerImageUrl }} style={styles.image} />
          <View style={styles.content}>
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
          <View style={{ flexGrow: 1 }} />
          {selectedNotification?.content?.deeplinkURL ? (
            <View style={[{ marginBottom: 32, paddingHorizontal: 16 }]}>
              <PrimaryButton
                primaryLabel={selectedNotification?.content?.buttonText}
                onPress={() => Linking.openURL(selectedNotification?.content?.deeplinkURL || DEEPLINKS.HOME)}
              />
            </View>
          ) : null}
        </ScrollView>
      )}
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.white },
  content: {
    paddingHorizontal: 16,
  },
  image: {
    width: '100%',
    height: 100,
    borderRadius: 0,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
});

export default NotificationDetailsScreen;
