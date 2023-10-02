import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Theme } from '@theme';

export default function Avatar() {
  return (
    <View style={styles.avatarContainer}>
      <View style={styles.avatar}>
        <Text style={styles.initials}>BK</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarContainer: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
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
});
