import React, { useRef, useState } from 'react';
import { useT } from '@transifex/react';

import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { ActionSheetRef } from 'react-native-actions-sheet';

// components
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import Spacer from '@components/Spacer';
import Avatar from './Avatar';
import ProfileHeader from './ProfileHeader';
import Container from '@components/Container';
import ErrorScreen from '@components/errorHandling/ErrorScreen';

import { useQuery } from '@tanstack/react-query';
import { fetchUser } from '@api';
import { mapUserData } from '../../mappings/getUser';
import { useAuthStore, useUserStore } from '@store';

//constants
import { Theme } from '@theme';
import { Image, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';
import ProfileAvatar from './ProfileAvatar';
import GeneralSettings from './Settings/GeneralSettings';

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
      setIsError(true);
    },
  });
  const profilePic = user?.profilePhoto ? `data:image/png;base64,${user?.profilePhoto}` : undefined;
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const { top } = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();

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
      <ProfileButtons isLoading={isLoading} />
      <Spacer spacing={24} />
      <GeneralSettings />
      <Spacer spacing={16} />
      <SignOutButton ref={actionSheetRef} onDismiss={onDismiss} onPress={onPressSignOut} isLoading={isLoading} />
      <Spacer spacing={24} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.grey[300],
  },
  profileContainer: { paddingTop: 12, justifyContent: 'space-between', alignItems: 'center', flexDirection: 'row' },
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
    top: Platform.OS === 'android' ? -750 : -700,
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
