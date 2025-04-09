import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import dayjs from 'dayjs';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

type HomeCardProps = {
  imageUrl: string;
  title: string;
  date: string;
  venue: string;
  isFavorite: boolean;
};

const HomeCard = (props: HomeCardProps) => {
  const { imageUrl, title, date, venue, isFavorite } = props;
  const { width: screenWidth } = Dimensions.get('window');

  return (
    <TouchableOpacity style={[styles.container, { width: 0.8 * screenWidth }]}>
      <FastImage source={{ uri: imageUrl }} style={styles.image} />
      <Spacer spacing={8} horizontal />
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <View style={{ flexGrow: 1 }} />
        <View style={styles.row}>
          <Text style={[styles.caption, styles.date]}>{dayjs(date).format('D MMM')}</Text>
          <Spacer spacing={4} horizontal />
          <Text style={[styles.caption, styles.venue]} numberOfLines={1}>
            {venue}
          </Text>
        </View>
      </View>
      <TouchableOpacity style={styles.favoriteButton}>
        <MoreIcons
          name={isFavorite ? 'filled_heart' : 'heart'}
          size={13}
          color={isFavorite ? Theme.colors.purple[500] : Theme.colors.darkBlue[900]}
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    height: 80,
    borderRadius: 8,
    padding: 8,
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  image: {
    borderRadius: 4,
    width: 64,
    height: 64,
  },
  title: {
    width: '90%',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  date: { color: Theme.colors.purple[500] },
  venue: { flex: 1, color: Theme.colors.grey[900] },
  caption: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
  },
});
export default HomeCard;
