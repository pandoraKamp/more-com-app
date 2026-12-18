import React from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import type { MappedEventContent } from '../../../types/eventDetails';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import WhitePrimaryButton from '@components/buttons/WhitePrimaryButton';

import { Theme } from '@theme';

type Props = {
  content: MappedEventContent | null;
  /** Minutes */
  duration: number | null;
  trailerUrl?: string;
};

/** Movie info over the bottom of the trailer: title, genres, duration, rating and "See trailer". */
const CinemaBannerInfo: React.FC<Props> = ({ content, duration, trailerUrl }) => {
  const t = useT();
  const movie = content?.movie;
  const genres = movie?.genres ?? [];
  const rating = movie?.rating;
  const title = movie?.year ? `${content?.title} (${movie.year})` : content?.title;

  return (
    <View>
      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      {genres.length > 0 ? <Text style={styles.genres}>{genres.join(', ')}</Text> : null}
      {duration || rating ? <Spacer spacing={8} /> : null}
      {duration ? (
        <View style={styles.row}>
          <MoreIcons name="clock" size={24} color={Theme.colors.white} />
          <Text style={styles.rowText}>
            {duration} {t('Minutes')}
          </Text>
        </View>
      ) : null}
      {rating ? (
        <View style={styles.row}>
          <MoreIcons name="star" size={24} color={Theme.colors.white} />
          <Text style={styles.rowText}>{rating.toFixed(1)}/10</Text>
        </View>
      ) : null}

      {trailerUrl ? (
        <>
          <Spacer spacing={12} />
          {/* WhitePrimaryButton translates the label itself */}
          <WhitePrimaryButton
            primaryLabel={t('See trailer')}
            onPress={() => Linking.openURL(trailerUrl)}
            fitContent
            containerStyle={styles.trailerButton}
          />
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  title: {
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  genres: {
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    marginTop: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowText: {
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  trailerButton: { alignSelf: 'flex-start' },
});

export default CinemaBannerInfo;
