import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useT } from '@transifex/react';

import type { MappedArtist } from '../../../mappings/getArtistDetails';

import Spacer from '@components/Spacer';
import FollowButton from '@components/buttons/FollowButton';

import { Theme } from '@theme';

type Props = {
  artist: MappedArtist;
  /** Tint for the name and followers — matches the header icons over the banner. */
  contentColor: string;
  onAuthRequired: () => void;
};

/** Circular avatar, centered name + followers and the follow button. */
const ArtistProfileHeader: React.FC<Props> = ({ artist, contentColor, onAuthRequired }) => {
  const t = useT();

  return (
    <>
      {artist.profileImg ? (
        <FastImage
          source={{ uri: artist.profileImg }}
          style={styles.profileImage}
          resizeMode={FastImage.resizeMode.cover}
        />
      ) : (
        <View style={[styles.profileImage, styles.profilePlaceholder]} />
      )}

      <Spacer spacing={8} />

      <Text style={[styles.title, { color: contentColor }]}>{artist.title}</Text>
      {artist.followers > 0 && (
        <>
          <Spacer spacing={8} />
          <Text style={[styles.followers, { color: contentColor }]}>
            {artist.followers.toLocaleString()} {t('followers')}
          </Text>
        </>
      )}
      <Spacer spacing={8} />
      <FollowButton artistId={artist.nodeId} onAuthRequired={onAuthRequired} style={styles.followButton} />
    </>
  );
};

const styles = StyleSheet.create({
  profileImage: {
    height: 140,
    width: 140,
    alignSelf: 'center',
    borderRadius: 70,
    borderWidth: 1,
    borderColor: Theme.colors.white,
  },
  profilePlaceholder: { backgroundColor: Theme.colors.darkBlue[900] },
  title: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    textAlign: 'center',
  },
  followers: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  followButton: { alignSelf: 'center' },
});

export default ArtistProfileHeader;
