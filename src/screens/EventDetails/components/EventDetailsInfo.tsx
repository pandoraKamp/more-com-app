import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import RenderHTML from 'react-native-render-html';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Spacer from '@components/Spacer';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';

import { Theme } from '@theme';

type EventDetailsInfoProps = {
  bannerUrl?: string;
  bannerImageUrl?: string;
  bannerHeight?: number;
  title?: string;
  subtitle?: string;
  venue?: string;
  venueAddress?: string;
  venueCity?: string;
  multipleVenues?: boolean;
  description?: string;
  onContentHeight?: (height: number) => void;
};

const EventDetailsInfo = ({
  bannerUrl,
  bannerImageUrl,
  bannerHeight,
  title,
  venue,
  venueAddress,
  subtitle,
  venueCity,
  multipleVenues,
  description,
  onContentHeight,
}: EventDetailsInfoProps) => {
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const t = useT();
  const bannerImage = bannerUrl
    ? bannerUrl.startsWith('http')
      ? bannerUrl
      : `${Config.BASE_URL_HOME}/${bannerUrl.replace(/^\/+/, '')}`
    : null;
  const displayDate = subtitle ?? '';
  const eventLocation = multipleVenues
    ? t('Multiple Venues')
    : `${venue ?? ''}, ${venueAddress ? `${venueAddress}, ` : ''}${venueCity ?? ''}`;

  return (
    <>
      {bannerImageUrl && (
        <View style={[styles.blurredBanner, { height: bannerHeight, paddingHorizontal: 16 }]} pointerEvents="none">
          <FastImage
            source={{ uri: bannerImageUrl }}
            style={StyleSheet.absoluteFillObject}
            resizeMode={FastImage.resizeMode.cover}
          />
          <BlurView
            blurType={Platform.OS === 'ios' ? 'regular' : 'light'}
            blurAmount={10}
            reducedTransparencyFallbackColor="white"
            style={StyleSheet.absoluteFillObject}
          />
          <LinearGradient
            colors={['transparent', 'white']}
            style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: Platform.OS === 'ios' ? 220 : 110 }}
          />
        </View>
      )}
      <View
        style={{ paddingHorizontal: 16, position: 'absolute', top: top + 60 }}
        onLayout={(e) => onContentHeight?.(top + 60 + e.nativeEvent.layout.height)}
      >
        {bannerImage ? (
          <FastImage
            source={{ uri: bannerImage }}
            style={styles.banner}
            resizeMode={FastImage.resizeMode.cover}
          />
        ) : (
          <View style={[styles.banner, styles.bannerPlaceholder]} />
        )}
        <Spacer spacing={16} />
        <Text style={styles.title} numberOfLines={3}>
          {title}
        </Text>
        <Spacer spacing={8} />
        <View>
          {displayDate ? <OrderListItemRow title={displayDate} icon={'calendar'} /> : null}
          <OrderListItemRow title={eventLocation} icon={'location-marker'} />
        </View>
        <Spacer spacing={24} />
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionHeaderText}>{t('Description')}</Text>
        </View>
        <View>
          <RenderHTML
            contentWidth={width - 32}
            enableExperimentalMarginCollapsing
            source={{ html: description ?? '' }}
            baseStyle={{
              color: Theme.colors.darkBlue[900],
              fontFamily: Theme.fonts.fontFamily.normal,
              fontSize: Theme.fonts.fontSize.body2,
            }}
            tagsStyles={{
              p: { marginTop: 0, marginBottom: 12 },
              body: { margin: 0, padding: 0 },
            }}
            systemFonts={[Theme.fonts.fontFamily.normal, Theme.fonts.fontFamily.semibold]}
          />
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  banner: {
    aspectRatio: 1,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 8,
  },
  blurredBanner: { overflow: 'hidden' },
  bannerPlaceholder: { backgroundColor: Theme.colors.darkBlue[900] },
  title: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
  },
  sectionHeader: { paddingBottom: 8 },
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
});

export default EventDetailsInfo;
