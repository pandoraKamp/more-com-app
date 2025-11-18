import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';

type ProileAvatarProps = {
  profileImg?: string;
  name?: string;
  initials?: string;
  editable?: boolean;
  onPress?: () => void;
};

const ProfileAvatar = ({ profileImg, name, initials, editable, onPress }: ProileAvatarProps) => {
  return initials ? (
    <View style={styles.avatarContainer}>
      <View style={styles.avatarWrapper}>
        <View style={styles.avatar}>
          {profileImg ? (
            <Image source={{ uri: profileImg }} style={styles.profilePhoto} />
          ) : initials ? (
            <Text style={styles.initials}>{initials}</Text>
          ) : null}
        </View>
      </View>
      {editable ? (
        <View style={styles.button}>
          <IconButton name="edit" size={22} color={Theme.colors.purple[500]} onPress={onPress} />
        </View>
      ) : null}
      <Spacer spacing={12} />
      {name && (
        <>
          <Spacer spacing={16} horizontal />
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
        </>
      )}
    </View>
  ) : null;
};

const styles = StyleSheet.create({
  avatarContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    flexShrink: 1,
  },
  profilePhoto: {
    height: 45,
    width: 45,
    borderRadius: 23,
  },
  avatarWrapper: {
    borderWidth: 1,
    borderColor: Theme.colors.white,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  avatar: {
    height: 45,
    width: 45,
    borderRadius: 23,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    lineHeight: 40,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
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
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    flexShrink: 1,
  },
});

export default ProfileAvatar;
