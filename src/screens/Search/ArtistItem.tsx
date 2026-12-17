import React from 'react';
import { Text, Pressable, View, StyleSheet } from 'react-native';

import FollowButton from '@components/buttons/FollowButton';

import { Theme } from '@theme';
import { Result } from '../../types/events';

interface ArtistItemProps {
  result: Result;
  onPress: () => void;
  onAuthRequired?: () => void;
}

const ArtistItem: React.FC<ArtistItemProps> = ({ result, onPress, onAuthRequired }) => {
  return (
    <Pressable style={styles.venueContainer} onPress={onPress}>
      <View style={styles.row}>
        <Text style={[styles.title, { maxWidth: '75%' }]} numberOfLines={2}>
          {result?.title}
        </Text>
        <FollowButton artistId={result.resultId} onAuthRequired={onAuthRequired} />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  venueContainer: {
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
});

export default ArtistItem;
