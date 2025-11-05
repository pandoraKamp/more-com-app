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
          initials={`${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`}
          name={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`}
          profileImg={profilePic}
        />
      )}
      <Spacer spacing={16} />
      <ProfileButtons isLoading={isLoading} />
      <SignOutButton ref={actionSheetRef} onDismiss={onDismiss} onPress={onPressSignOut} isLoading={isLoading} />
    </Container>
  );
}
