import React, { useCallback } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

// components
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import Spacer from '@components/Spacer';
import Avatar from './components/Avatar';
import ProfileHeader from './ProfileHeader';

//constants
import { Theme } from '@theme';

//types
import { StatusType, User } from '@types';
import { useUserStore } from '../../store/useUserStore';

export function Profile() {
  const {user, fetchUserStatus} = useUserStore();
  const profilePic = user?.profilePhoto ? `data:image/png;base64,${user?.profilePhoto}` : undefined;
  const isLoading = fetchUserStatus === StatusType.LOADING || (StatusType.SUCCESS && !user?.firstName);
  const { width } = useWindowDimensions();

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View style={styles.container}>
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
        <SignOutButton />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
    paddingHorizontal: 16,
  },
});
