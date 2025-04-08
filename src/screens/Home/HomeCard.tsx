import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Theme } from '@theme';
import FastImage from 'react-native-fast-image';
import Spacer from '@components/Spacer';

type HomeCardProps = {
  imageUrl: string;
  title: string;
  date: string;
  venue: string;
};

const HomeCard = (props: HomeCardProps) => {
  const { imageUrl, title, date, venue } = props;

  return (
    <TouchableOpacity style={styles.container}>
      <FastImage source={{ uri: imageUrl }} style={styles.image} />
      <Spacer spacing={8} />
      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      <View style={{ flexGrow: 1 }} />
      <Text style={[styles.caption, { color: Theme.colors.purple[500] }]}>{date}</Text>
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
  image: {
    borderRadius: 8,
    width: 223,
    height: 127,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  caption: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
  },
});
export default HomeCard;
