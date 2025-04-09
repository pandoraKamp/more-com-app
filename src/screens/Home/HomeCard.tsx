import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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

  return (
    <TouchableOpacity style={styles.container}>
      <FastImage source={{ uri: imageUrl }} style={styles.image} />
      <TouchableOpacity style={styles.favoriteButton}>
        <MoreIcons
          name={isFavorite ? 'filled_heart' : 'heart'}
          size={13}
          color={isFavorite ? Theme.colors.purple[500] : Theme.colors.darkBlue[900]}
        />
      </TouchableOpacity>
      <Spacer spacing={8} />
      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      <View style={{ flexGrow: 1 }} />
      <Text style={[styles.caption, { color: Theme.colors.purple[500] }]}>{dayjs(date).format('D MMM')}</Text>
      <Spacer spacing={2} />
      <Text style={[styles.caption, { color: Theme.colors.grey[900] }]}>{venue}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 239,
    height: 227,
    borderRadius: 8,
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 12,
    backgroundColor: Theme.colors.white,
  },
  favoriteButton: {
    height: 24,
    width: 24,
    borderRadius: 12,
    backgroundColor: Theme.colors.white,
    zIndex: 1,
    position: 'absolute',
    top: 16,
    right: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    borderRadius: 8,
    width: 223,
    height: 127,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  caption: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
  },
});
export default HomeCard;
