import React, { useRef } from 'react';
import { useWindowDimensions } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { ActionSheetRef } from 'react-native-actions-sheet';

// components
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import Spacer from '@components/Spacer';
import Avatar from './components/Avatar';
import ProfileHeader from './ProfileHeader';
import Container from '@components/Container';

import { useQuery } from '@tanstack/react-query';
import { fetchUser } from '@api';
import { mapUserData } from '../../mappings/getUser';

//constants
import { useUserStore } from '@store';

export function Profile() {
  const { setUser } = useUserStore();
  const { width } = useWindowDimensions();
  const {
    data: user,
    isLoading,
  } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    onSuccess: (data) => {
      setUser(mapUserData(data));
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

  return (
    <Container>
        <ProfileHeader />
        {isLoading ? (
          <SkeletonContent
            containerStyle={{ height: 180, alignItems: 'center' }}
            isLoading={true}
            useNativeDriver={true}
            layout={[
              { key: 'avatar', width: 120, height: 120, borderRadius: 60 },
              { key: 'title', width: width - 32, height: 24, marginTop: 16 },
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
        <ProfileButtons />
        <SignOutButton ref={actionSheetRef} onDismiss={onDismiss} onPress={onPressSignOut}/>
    </Container>
  );
}
