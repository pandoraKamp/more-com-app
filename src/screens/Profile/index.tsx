import React, { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

// components
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import Spacer from '@components/Spacer';
import Avatar from './Avatar';
import ProfileHeader from './ProfileHeader';
import Container from '@components/Container';

import { useQuery } from '@tanstack/react-query';
import { fetchUser } from '@api';
import { mapUserData } from '../../mappings/getUser';
import { useAuthStore, useUserStore } from '@store';

//constants
import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../constants/routes';

export function Profile({ navigation }) {
  const { user, setUser } = useUserStore();
  const { isAuthenticated } = useAuthStore();
  const { isLoading } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    enabled: isAuthenticated && !user?.id,
    onSuccess: (data) => {
      setUser(mapUserData(data));
    },
    onError: (err) => {
      navigation.navigate(PROFILE_ROUTES.LOGIN_ERROR);
    },
  });
  const profilePic = user?.profilePhoto ? `data:image/png;base64,${user?.profilePhoto}` : undefined;
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const tabBarHeight = useBottomTabBarHeight();

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      Intercom.setLauncherVisibility(Visibility.VISIBLE);
      Intercom.setBottomPadding(tabBarHeight + 140);
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => {
      Intercom.setLauncherVisibility(Visibility.GONE);
    });
    return unsubscribe;
  }, [navigation]);

  const onDismiss = () => {
    actionSheetRef.current?.hide();
  };

  const onPressSignOut = () => {
    actionSheetRef.current?.show();
  };

  return (
    <Container>
      <ProfileHeader />
      {isLoading || !user ? (
        <SkeletonContent
          containerStyle={{ height: 180, alignItems: 'center' }}
          isLoading={true}
          useNativeDriver={true}
          boneColor={Theme.colors.grey[600]}
          layout={[
            { key: 'avatar', width: 120, height: 120, borderRadius: 60 },
            { key: 'title', width: 156, height: 24, marginTop: 16 },
          ]}
        />
      ) : (
        <Avatar
          initials={`${user?.firstName[0]}${user?.lastName[0]}`}
          name={`${user?.firstName} ${user?.lastName}`}
          profileImg={profilePic}
        />
      )}
      <Spacer spacing={16} />
      <ProfileButtons isLoading={isLoading} />
      <SignOutButton ref={actionSheetRef} onDismiss={onDismiss} onPress={onPressSignOut} isLoading={isLoading} />
    </Container>
  );
}
