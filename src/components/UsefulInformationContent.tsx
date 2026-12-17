import { Dimensions, StyleSheet, Text, View } from 'react-native';
import RenderHTML from 'react-native-render-html';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { ACCESSIBILITY_OPTIONS } from '../constants/search';
import type { EventProperties } from '../types/orderDetails';

// Handles both standard percent-encoding and non-standard %uXXXX sequences
export const safeDecodeURIComponent = (str: string): string => {
  if (!str) return '';
  try {
    const withUnicodeReplaced = str.replace(/%u([0-9A-Fa-f]{4})/gi, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16)),
    );
    return decodeURIComponent(withUnicodeReplaced);
  } catch {
    try {
      return str
        .replace(/%u([0-9A-Fa-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/%([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    } catch {
      return str;
    }
  }
};

interface Props {
  eventProperties: EventProperties;
  VenueMap: React.ComponentType<{ venueMapUrl: string }>;
}

const UsefulInformationContent = ({ eventProperties, VenueMap }: Props) => {
  const t = useT();
  const { width } = Dimensions.get('window');

  return (
    <>
      <View style={styles.sectionContainer}>
        <View style={styles.row}>
          <MoreIcons name={'clock'} size={24} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.semiboldText}>{t('Event Duration')}</Text>
        </View>
        <Spacer spacing={4} />
        <Text style={[styles.normalText, { left: 4 }]}>
          {eventProperties.duration} {t('min')}
        </Text>
      </View>
      <Spacer spacing={8} />
      {eventProperties.intermission !== 0 ? (
        <>
          <View style={styles.sectionContainer}>
            <View style={styles.row}>
              <MoreIcons name={'intermission'} size={24} />
              <Spacer spacing={4} horizontal />
              <Text style={styles.semiboldText}>{t('Intermission')}</Text>
            </View>
            <Spacer spacing={4} />
            <Text style={[styles.normalText, { left: 4 }]}>
              {eventProperties.intermission} {t('min')}
            </Text>
          </View>
          <Spacer spacing={8} />
        </>
      ) : null}
      {eventProperties.accessibility !== 0 ? (
        <>
          <View style={styles.sectionContainer}>
            <View style={styles.row}>
              <MoreIcons name={'accessibility'} size={24} />
              <Spacer spacing={4} horizontal />
              <Text style={styles.semiboldText}>{t('Accessibility')}</Text>
            </View>
            <Spacer spacing={4} />
            {Object.values(ACCESSIBILITY_OPTIONS)
              .filter((option) => eventProperties.accessibility & option.bit)
              .map((result) => (
                <View key={result.id} style={{ flexDirection: 'row' }}>
                  <MoreIcons name={'check'} color={Theme.colors.green[500]} size={24} />
                  <Spacer spacing={4} horizontal />
                  <Text style={styles.normalText}>{t(result.text)}</Text>
                </View>
              ))}
          </View>
          <Spacer spacing={8} />
        </>
      ) : null}
      <View style={styles.sectionContainer}>
        <View style={styles.row}>
          <MoreIcons name={'seating'} size={24} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.semiboldText}>{t('Seating Options')}</Text>
        </View>
        <Spacer spacing={4} />
        <Text style={[styles.normalText, { left: 4 }]}>
          {eventProperties.hasSeats ? t('Available') : t('Not available')}
        </Text>
      </View>
      <Spacer spacing={8} />
      <View style={styles.sectionContainer}>
        <View style={styles.row}>
          <MoreIcons name={'parking'} size={24} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.semiboldText}>{t('Parking')}</Text>
        </View>
        <Spacer spacing={4} />
        <Text style={[styles.normalText, { left: 4 }]}>
          {eventProperties.hasParking ? t('Available') : t('Not available')}
        </Text>
      </View>
      {eventProperties.accessInfo ? (
        <>
          <Spacer spacing={8} />
          <View style={styles.sectionContainer}>
            <View style={styles.row}>
              <MoreIcons name={'access'} size={24} />
              <Spacer spacing={4} horizontal />
              <Text style={styles.semiboldText}>{t('Access to venue')}</Text>
            </View>
            <Spacer spacing={4} />
            <RenderHTML
              contentWidth={width - 32}
              source={{ html: safeDecodeURIComponent(eventProperties.accessInfo) }}
              baseStyle={{
                color: Theme.colors.darkBlue[900],
                fontFamily: Theme.fonts.fontFamily.normal,
                fontSize: Theme.fonts.fontSize.body2,
                paddingLeft: 4,
              }}
              tagsStyles={{
                p: { margin: 0, padding: 0 },
                body: { margin: 0, padding: 0 },
              }}
              systemFonts={[Theme.fonts.fontFamily.normal, Theme.fonts.fontFamily.semibold]}
            />
          </View>
        </>
      ) : null}
      <Spacer spacing={8} />
      {eventProperties.venueMapUrl ? (
        <View style={styles.sectionContainer}>
          <View style={styles.row}>
            <MoreIcons name={'location-marker'} size={24} />
            <Spacer spacing={4} horizontal />
            <Text style={styles.semiboldText}>{t('Venue location')}</Text>
          </View>
          <Spacer spacing={4} />
          <VenueMap venueMapUrl={eventProperties.venueMapUrl} />
        </View>
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
  },
  sectionContainer: {
    borderRadius: 8,
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 12,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default UsefulInformationContent;
