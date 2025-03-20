import React, { useRef } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { ActionSheetRef } from 'react-native-actions-sheet';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';

// components
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import Spacer from '@components/Spacer';
import Avatar from './components/Avatar';
import ProfileHeader from './ProfileHeader';

import { useQuery } from '@tanstack/react-query';
import { fetchUser } from '@api';
import { mapUserData } from '../../mappings/getUser';

//constants
import { Theme } from '@theme';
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
  
  const tabBarHeight = useBottomTabBarHeight();
  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    return () => Intercom.setLauncherVisibility(Visibility.GONE);
  });

  const onDismiss = () => {
    actionSheetRef.current?.hide();
    Intercom.setLauncherVisibility(Visibility.VISIBLE)
  };

  const onPressSignOut = () => {
    actionSheetRef.current?.show();
    Intercom.setLauncherVisibility(Visibility.GONE)
  };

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
        <SignOutButton ref={actionSheetRef} onDismiss={onDismiss} onPress={onPressSignOut}/>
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
