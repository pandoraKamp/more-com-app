import React, { useCallback } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

//api calls
import { fetchUser } from '@api';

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

export function Profile() {
  const { data, status, refetch } = useQuery<User | undefined, Error>(['user'], fetchUser);
  const profilePic = data?.profilePhoto ? `data:image/png;base64,${data?.profilePhoto}` : undefined;
  const isLoading = status === StatusType.LOADING || (StatusType.SUCCESS && !data?.firstName && !data?.lastName);
  const {width} = useWindowDimensions();
  console.log({ isLoading, status }, !data);

  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch]),
  );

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
            initials={`${data?.firstName[0]}${data?.lastName[0]}`}
            name={`${data?.firstName} ${data?.lastName}`}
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
