import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';

export default function ProfileAvatar() {
  return (
    <View style={styles.avatarContainer}>
      <View style={styles.avatar}>
        <Text style={styles.initials}>BK</Text>
      </View>
      <Spacer spacing={16}/>
      <Text style={styles.name}>Barbie Ken</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarContainer: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 16
  },
  avatar: {
    flexDirection: 'column',
    height: 120,
    width: 120,
    borderRadius: 60,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    lineHeight: 40,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: 32,
    fontWeight: '600',
    color: Theme.colors.purple[500],
  },
  name: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.h6,
  },
});
