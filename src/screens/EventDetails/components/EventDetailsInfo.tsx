import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import RenderHTML from 'react-native-render-html';
import { useT } from '@transifex/react';
import Config from 'react-native-config';

import Spacer from '@components/Spacer';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';

import { Theme } from '@theme';

type EventDetailsInfoProps = {
  bannerUrl?: string;
  title?: string;
  subtitle?: string;
  venue?: string;
  venueAddress?: string;
  venueCity?: string;
  multipleVenues?: boolean;
  description?: string;
};

const EventDetailsInfo = ({
  bannerUrl,
  title,
  venue,
  venueAddress,
  subtitle,
  venueCity,
  multipleVenues,
  description,
}: EventDetailsInfoProps) => {
  const { width } = useWindowDimensions();
  const t = useT();
  const bannerImage = bannerUrl ? `${Config.BASE_URL_HOME}/${bannerUrl}` : null;
  const displayDate = subtitle ?? '';
  const eventLocation = multipleVenues
    ? t('Multiple Venues')
    : `${venue}, ${venueAddress ?? `${venueAddress}, `}${venueCity}` ?? '';

  return (
    <View>
      {bannerImage ? (
        <Image source={{ uri: bannerImage }} style={[styles.banner]} resizeMode="cover" />
      ) : (
        <View style={[styles.banner, styles.bannerPlaceholder]} />
      )}
      <Spacer spacing={16} />
      <Text style={styles.title} numberOfLines={3}>
        {title}
      </Text>
      <Spacer spacing={8} />
      <View style={styles.metaRow}>
        {displayDate ? <OrderListItemRow title={displayDate} icon={'calendar'} /> : null}
        <OrderListItemRow title={eventLocation} icon={'location-marker'} />
      </View>
      <Spacer spacing={24} />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionHeaderText}>{t('Description')}</Text>
      </View>
      <View style={styles.descriptionContainer}>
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
  );
};

const styles = StyleSheet.create({
  banner: { height: 358, width: 358, alignSelf: 'center', borderRadius: 8 },
  bannerPlaceholder: { backgroundColor: Theme.colors.darkBlue[900] },
  title: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    paddingHorizontal: 16,
  },
  metaRow: { paddingHorizontal: 16 },
  sectionHeader: { paddingHorizontal: 16, paddingBottom: 8 },
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  descriptionContainer: { paddingHorizontal: 16 },
});

export default EventDetailsInfo;
