import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton } from '@components/buttons';
import { Theme } from '@theme';

export default function ProfileHeader() {
  return (
    <View style={styles.iconButtonsContainer}>
      <IconButton name="profile-gear" size={32} color={Theme.colors.purple[500]} style={styles.gearButton} />
      <IconButton name="profile-notification-bell" size={32} color={Theme.colors.purple[500]}>
        <Text style={styles.iconButtonBadge}>+99</Text>
      </IconButton>
    </View>
  );
}

const styles = StyleSheet.create({
  iconButtonsContainer: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'flex-end',
    paddingRight: 16,
  },
  gearButton: {
    paddingRight: 16,
  },
  iconButtonBadge: {
    fontSize: 10,
    left: 23,
    bottom: 35,
    color: Theme.colors.purple[500],
    fontFamily: 'AvertaPE-Regular',
    fontWeight: '600',
  },
});
