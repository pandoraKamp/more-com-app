import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Theme } from '@theme';
import ProfileButton from './components/ProfileButton';

export default function ProfileButtons() {
  return (
    <View style={styles.container}>
      <ProfileButton
        title="My Profile"
        onPress={() => console.log(1)}
        underlayColor={Theme.colors.grey[200]}
        leftIconProps={{
          name: 'profile-profile',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.topButtonContainer}
      />
      <ProfileButton
        title="Account Settings"
        onPress={() => console.log(1)}
        underlayColor={Theme.colors.grey[200]}
        leftIconProps={{
          name: 'profile-account',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.middleButtonContainer}
      />
      <ProfileButton
        title="Ticket Profiles"
        onPress={() => console.log(1)}
        underlayColor={Theme.colors.grey[200]}
        leftIconProps={{
          name: 'profile-ticket',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.middleButtonContainer}
      />
      <ProfileButton
        title="Shipping addresses"
        onPress={() => console.log(1)}
        underlayColor={Theme.colors.grey[200]}
        leftIconProps={{
          name: 'profile-shipping',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.middleButtonContainer}
      />
      <ProfileButton
        title="Support"
        onPress={() => console.log(1)}
        underlayColor={Theme.colors.grey[200]}
        leftIconProps={{
          name: 'profile-support',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.bottomButtonContainer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
  },
  topButtonContainer: {
    paddingTop: 16,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  middleButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  bottomButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
});
