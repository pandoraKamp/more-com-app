import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';

type AvatarProps = {
  profileImg?: string;
  name?: string;
  initials?: string;
};

export default function Avatar({ profileImg, name, initials }: AvatarProps) {

  return (
    <View style={styles.avatarContainer}>
      <View style={styles.avatar}>
        {profileImg ? (
          <Image source={{ uri: `data:image/png;base64,${profileImg}` }} style={styles.profilePhoto} />
        ) : (
          <Text style={styles.initials}>{initials}</Text>
        )}
      </View>
      <Spacer spacing={16} />
      {name && <Text style={styles.name}>{name}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  avatarContainer: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 16,
  },
  profilePhoto: {
    height: 120,
    width: 120,
    borderRadius: 60,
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
