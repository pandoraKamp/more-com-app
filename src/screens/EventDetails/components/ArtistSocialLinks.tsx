import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import type { MappedArtist } from '../../../mappings/getArtistDetails';

import IconButton from '@components/buttons/IconButton';

import { Theme } from '@theme';

const SOCIAL_ICONS: Record<string, string> = {
  instagram: 'insta',
  facebook: 'facebook',
  tikTok: 'tiktok',
  youTube: 'youtube',
  twitter: 'twitter',
};

const bannerImage = require('../../../../assets/images/Socialgradient.jpg');

type Props = {
  social: MappedArtist['social'];
};

/** Gradient banner with social icon buttons and the website as a text link underneath. */
const ArtistSocialLinks: React.FC<Props> = ({ social }) => {
  // Website is shown as a text link under the icons; everything else as an icon.
  const socialLinks = Object.entries(social).filter(([key, url]) => key !== 'website' && !!url) as [string, string][];
  const websiteUrl = social.website;
  const websiteLabel = websiteUrl?.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

  if (socialLinks.length === 0 && !websiteUrl) return null;

  return (
    <View style={styles.banner}>
      <FastImage source={bannerImage} style={StyleSheet.absoluteFillObject} resizeMode={FastImage.resizeMode.cover} />
      <View style={styles.socialRow}>
        {socialLinks.map(([key, url]) => (
          <IconButton
            key={key}
            name={SOCIAL_ICONS[key] ?? key}
            size={32}
            color={Theme.colors.darkBlue[900]}
            onPress={() => Linking.openURL(url)}
            hitSlop={8}
          />
        ))}
      </View>
      {!!websiteUrl ? (
        <Pressable onPress={() => Linking.openURL(websiteUrl)} hitSlop={8}>
          {({ pressed }) => (
            <Text style={[styles.websiteLink, pressed && styles.websiteLinkPressed]} numberOfLines={1}>
              {websiteLabel}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    width: '100%',
    minHeight: 93,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  socialRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 24 },
  websiteLink: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  websiteLinkPressed: {
    opacity: 0.6,
  },
});

export default ArtistSocialLinks;
