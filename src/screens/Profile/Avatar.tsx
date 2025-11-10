import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';

type AvatarProps = {
  profileImg?: string;
  name?: string;
  initials?: string;
  editable?: boolean;
  onPress?: () => void;
};

const Avatar = ({ profileImg, name, initials, editable, onPress }: AvatarProps) => {
  return initials ? (
    <View style={styles.avatarContainer}>
      <View style={styles.avatar}>
        {profileImg ? (
          <Image source={{ uri: profileImg }} style={styles.profilePhoto} />
        ) : initials ? (
          <Text style={styles.initials}>{initials}</Text>
        ) : null}
      </View>
      {editable ? (
        <View style={styles.button}>
          <IconButton name="edit" size={22} color={Theme.colors.purple[500]} onPress={onPress} />
        </View>
      ) : null}
      <Spacer spacing={12} />
      {name && <Text style={styles.name}>{name}</Text>}
    </View>
  ) : null;
};

const styles = StyleSheet.create({
  avatarContainer: {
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
    color: Theme.colors.darkBlue[900],
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: Theme.colors.purple[500],
    top: -24,
    left: 44,
  },
  name: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
  },
});

export default Avatar;
