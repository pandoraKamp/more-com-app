import React, { useRef, useState } from 'react';
import { Platform } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { ActionSheetRef } from 'react-native-actions-sheet';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';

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
import { useUserStore } from '@store';

//constants
import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../constants/routes';

export function Profile({ navigation }) {
  const { setUser } = useUserStore();
  const {
    data: user,
    isLoading,
  } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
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
  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    return () => Intercom.setLauncherVisibility(Visibility.GONE);
  });

  const onDismiss = () => {
    actionSheetRef.current?.hide();
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
  };

  const onPressSignOut = () => {
    actionSheetRef.current?.show();
    Intercom.setLauncherVisibility(Visibility.GONE);
  };

  return (
    <Container>
      <ProfileHeader />
      {isLoading ? (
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
