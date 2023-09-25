import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Theme } from '../../theme';

export default function ProfileAvatar() {
  return (
    <View style={styles.avatarContainer}>
      <View style={styles.avatar}>
        <Text style={styles.initials}>BK</Text>
      </View>
      <Text style={styles.name}>Barbie Ken</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[200],
    padding: '5%',
  },
  avatarContainer: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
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
    marginTop: 16,
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontWeight: '600',
    fontSize: 20,
  },
});
