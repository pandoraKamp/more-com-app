import React, { useCallback, useRef, useState } from 'react';
import { useT } from '@transifex/react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { BottomSheetRef } from '@components/BottomSheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

// components
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import Spacer from '@components/Spacer';
import ProfileHeader from './ProfileHeader';
import ErrorScreen from '@components/errorHandling/ErrorScreen';
import ProfileAvatar from './ProfileAvatar';
import GeneralSettings from './Settings/GeneralSettings';

import { useFocusEffect } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { fetchUser } from '@api';
import { mapUserData } from '../../mappings/getUser';
import { useAuthStore, useUserStore } from '@store';
import { logEvent, formatApiErrorParams } from '../../helpers/analyticsHelper';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';

//constants
import { Theme } from '@theme';

const gradient = require('../../../assets/images/Gradients_homepage.png');

export function Profile({ navigation }) {
  const t = useT();
  const { user, setUser } = useUserStore();
  const { login, isAuthenticated } = useAuthStore();
  const [error, setIsError] = useState(false);
  const { isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    enabled: isAuthenticated && !user?.id,
    onSuccess: (data) => {
      setUser(mapUserData(data));
    },
    onError: (err) => {
      logEvent('get_user_profile_failed', formatApiErrorParams(err));
      setIsError(true);
    },
  });
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) {
        fetchUser().then((data) => setUser(mapUserData(data))).catch(() => {});
      }
    }, [isAuthenticated]),
  );

  const profilePic = user?.profilePhoto ? `data:image/png;base64,${user?.profilePhoto}` : undefined;
  const actionSheetRef = useRef<BottomSheetRef>(null);
  const { top } = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { width } = useWindowDimensions();

  const onDismiss = () => {
    actionSheetRef.current?.hide();
  };

  const onPressSignOut = () => {
    actionSheetRef.current?.show();
  };

  if (error) {
    return (
      <ErrorScreen
        title={t('Something went wrong.')}
        subtitle={t('Please sign in again to access your profile.')}
        label={t('Sign in')}
        onPressTryAgain={login}
      />
    );
  }

  if (isLoading || !user) {
    return (
      <View style={[styles.container, { paddingTop: top, paddingBottom: tabBarHeight }]}>
        <Image source={gradient} style={styles.gradient} resizeMode="contain" />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View
            style={{
              borderWidth: 1,
              borderColor: Theme.colors.white,
              width: 48,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 24,
              marginTop: 16,
            }}
          >
            <SkeletonContent
              boneColor={Theme.colors.grey[600]}
              isLoading={true}
              layout={[{ key: 'avatar', width: 44, height: 44, borderRadius: 22 }]}
            />
          </View>
          <View>
            <Spacer spacing={4} horizontal />
            <SkeletonContent
              containerStyle={{ paddingHorizontal: 16, marginVertical: 12 }}
              boneColor={Theme.colors.grey[600]}
              isLoading={true}
              layout={[{ key: 'name', width: 156, height: 20, borderRadius: 4 }]}
            />
          </View>
        </View>
        <Spacer spacing={24} />
        <SkeletonContent
          containerStyle={{ alignSelf: 'flex-start' }}
          boneColor={Theme.colors.grey[600]}
          isLoading={true}
          layout={[{ key: 'title1', width: 156, height: 20, borderRadius: 4 }]}
        />
        <Spacer spacing={8} />
        <ProfileButtons isLoading />
        <Spacer spacing={24} />
        <SkeletonContent
          containerStyle={{ alignSelf: 'flex-start' }}
          boneColor={Theme.colors.grey[600]}
          isLoading={true}
          layout={[{ key: 'option1', width: 156, height: 20, borderRadius: 4 }]}
        />
        <Spacer spacing={8} />
        <ProfileButtons isLoading />
        <Spacer spacing={24} />
        <SkeletonContent
          containerStyle={{ alignSelf: 'flex-start' }}
          boneColor={Theme.colors.grey[600]}
          isLoading={true}
          layout={[{ key: 'option2', width: 156, height: 20, borderRadius: 4 }]}
        />
        <Spacer spacing={8} />
        <ProfileButtons isLoading />
        <Spacer spacing={24} />
        <SkeletonContent
          containerStyle={{ alignSelf: 'flex-start' }}
          boneColor={Theme.colors.grey[600]}
          isLoading={true}
          layout={[{ key: 'title2', width: 156, height: 20, borderRadius: 4 }]}
        />
        <Spacer spacing={8} />
        <SkeletonContent
          containerStyle={styles.buttonContainer}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[
            { key: 'my_account', width: width - 48, height: 24 },
            { key: 'spacer', width: 0, height: 16 },
            { key: 'account_settings', width: width - 48, height: 24 },
            { key: 'spacer2', width: 0, height: 16 },
            { key: 'account_settings2', width: width - 48, height: 24 },
          ]}
        />
        <Spacer spacing={16} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { paddingTop: top, paddingBottom: tabBarHeight }]}
      showsVerticalScrollIndicator={false}
    >
      <Image source={gradient} style={styles.gradient} resizeMode="contain" />
      <View style={styles.profileContainer}>
        <ProfileAvatar
          initials={`${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`}
          name={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
          profileImg={profilePic}
        />
        <ProfileHeader />
      </View>
      <Spacer spacing={24} />
      <ProfileButtons />
      <Spacer spacing={24} />
      <GeneralSettings />
      <Spacer spacing={24} />
      <SignOutButton ref={actionSheetRef} onDismiss={onDismiss} onPress={onPressSignOut} />
      <Spacer spacing={48} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.grey[300],
  },
  buttonContainer: {
    backgroundColor: 'white',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  profileContainer: {
    paddingTop: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
    flexDirection: 'row',
  },
  innerContainer: {
    alignItems: 'center',
    padding: 16,
  },
  image: {
    height: 84,
    width: 84,
  },
  gradient: {
    width: 1215,
    height: 1079,
    top: Platform.OS === 'android' ? -750 : -650,
    left: -550,
    position: 'absolute',
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});
