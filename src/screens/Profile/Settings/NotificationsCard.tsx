import { Dimensions, Pressable, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import FastImage from 'react-native-fast-image';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useNavigation } from '@react-navigation/native';

import { useUserStore } from '@store';
import { timeAgo } from '../../../helpers/notifications';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { memo } from 'react';
import { useT } from '@transifex/react';

type NotificationsCardProps = {
  id: number;
  imageUrl: string;
  title: string;
  subtitle: string;
  isLoading: boolean;
  style?: ViewStyle;
  url?: string;
  read?: boolean;
  date: string;
  onPress?: () => void;
};
const placeholderImage = require('../../../../assets/images/placeholder.png');

const NotificationsCard = (props: NotificationsCardProps) => {
  const { id, date, imageUrl, title, subtitle, isLoading, style, url, read, onPress } = props;
  const t = useT();
  const { width: screenWidth } = Dimensions.get('window');
  const IMAGE_SIZE = 70;
  const PADDING_HORIZONTAL = 24;
  const navigation = useNavigation();
  const { setCurrentUrl } = useUserStore();

  const handleCardPress = () => {
    if (onPress) {
      onPress();
      return;
    }
  };

  return isLoading ? (
    <View style={[styles.container, { width: screenWidth - 2 * PADDING_HORIZONTAL }]}>
      <SkeletonContent
        containerStyle={{ width: IMAGE_SIZE }}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'image', width: IMAGE_SIZE, height: IMAGE_SIZE, borderRadius: 8 }]}
      />
      <Spacer spacing={8} horizontal />
      <SkeletonContent
        containerStyle={{ flex: 1 }}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[
          {
            key: 'title1',
            width: screenWidth - IMAGE_SIZE - 2 * PADDING_HORIZONTAL - 16,
            height: 16,
            borderRadius: 4,
          },
          { key: 'spacer', width: 0, height: 4, borderRadius: 4 },
          {
            key: 'title2',
            width: screenWidth - IMAGE_SIZE - 2 * PADDING_HORIZONTAL - 16,
            height: 12,
            borderRadius: 4,
          },
          { key: 'spacer1', width: 0, height: 4, borderRadius: 4 },
          {
            key: 'title3',
            width: screenWidth - IMAGE_SIZE - 2 * PADDING_HORIZONTAL - 16,
            height: 12,
            borderRadius: 4,
          },
          { key: 'spacer2', width: 0, height: 8, borderRadius: 4 },
          {
            key: 'title4',
            width: 100,
            height: 10,
            borderRadius: 4,
          },
        ]}
      />
    </View>
  ) : (
    <Pressable style={style} onPress={handleCardPress}>
      <View style={[styles.container, !read ? { backgroundColor: Theme.colors.grey[200] } : {}]}>
        <FastImage source={{ uri: imageUrl }} style={styles.image} defaultSource={placeholderImage} />
        <Spacer spacing={8} horizontal />
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
          <View style={{ flexGrow: 1 }} />
          <Text style={styles.caption}>{timeAgo(date, t)}</Text>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 86,
    borderRadius: 8,
    padding: 8,
    flexDirection: 'row',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  image: {
    borderRadius: 8,
    width: 70,
    height: 70,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[300],
    includeFontPadding: false,
  },
  caption: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.overline,
    includeFontPadding: false,
    lineHeight: 24,
  },
});

export default memo(
  NotificationsCard,
  (prev, next) =>
    prev.imageUrl === next.imageUrl &&
    prev.title === next.title &&
    prev.subtitle === next.subtitle &&
    prev.url === next.url &&
    prev.read === next.read,
);
