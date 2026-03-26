import { StyleSheet, Text, View, Dimensions } from 'react-native';
import RenderHTML from 'react-native-render-html';
import { useT } from '@transifex/react';
import { useQuery } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';

import { useOrdersStore } from '@store';
import { getEventProperties } from '@api';
import { mapEventProperties } from '../../mappings/getOrderDetails';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import UsefulInformationSkeleton from './UsefulInformationSkeleton';
import VenueMapWebView from './VenueMapWebView';
import DrawerContent from './DrawerContent';

import { Theme } from '@theme';
import { ACCESSIBILITY_OPTIONS } from '../../constants/search';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const safeDecodeURIComponent = (str: string): string => {
  if (!str) return '';
  try {
    // Replace non-standard %uXXXX escapes with actual Unicode characters
    const withUnicodeReplaced = str.replace(/%u([0-9A-Fa-f]{4})/gi, (_, hex) => {
      return String.fromCharCode(parseInt(hex, 16));
    });
    // Then decode standard percent-encoding
    return decodeURIComponent(withUnicodeReplaced);
  } catch {
    // Fallback: manual decode of %XX sequences (for ASCII only)
    try {
      return str
        .replace(/%u([0-9A-Fa-f]{4})/gi, (_, hex) =>
          String.fromCharCode(parseInt(hex, 16))
        )
        .replace(/%([0-9A-Fa-f]{2})/g, (_, hex) =>
          String.fromCharCode(parseInt(hex, 16))
        );
    } catch {
      return str;
    }
  }
};

const UsefulInformation = ({ onClose }: { onClose: () => void }) => {
  const t = useT();
  const { width } = Dimensions.get('window');
  const orderDetails = useOrdersStore()?.orderDetails;
  const eventProperties = useOrdersStore()?.eventProperties;
  const setEventProperties = useOrdersStore((state) => state.setEventProperties);

  const { isLoading } = useQuery({
    queryKey: ['eventProperties', orderDetails?.eventId],
    queryFn: () => {
      if (!orderDetails?.eventId) {
        throw new Error('No event ID');
      }
      return getEventProperties(orderDetails.eventId);
    },
    select: mapEventProperties,
    enabled: !!orderDetails?.eventId && !eventProperties,
    retry: 2,
    onSuccess: (data) => {
      setEventProperties(data);
    },
    onError: () => {
      onClose();
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  // Show skeleton while loading
  if (!eventProperties || isLoading) {
    return <UsefulInformationSkeleton />;
  }
  console.log(safeDecodeURIComponent(eventProperties.accessInfo));
  return (
    <DrawerContent title={t('Useful Information')}>
      <View style={styles.sectionContainer}>
        <View style={styles.row}>
          <MoreIcons name={'clock'} size={24} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.semiboldText}>{t('Event Duration')}</Text>
        </View>
        <Spacer spacing={4} />
        <Text style={[styles.normalText, { left: 4 }]}>
          {eventProperties?.duration} {t('min')}
        </Text>
      </View>
      <Spacer spacing={8} />
      {eventProperties?.intermission !== 0 ? (
        <>
          <View style={styles.sectionContainer}>
            <View style={styles.row}>
              <MoreIcons name={'intermission'} size={24} />
              <Spacer spacing={4} horizontal />
              <Text style={styles.semiboldText}>{t('Intermission')}</Text>
            </View>
            <Spacer spacing={4} />
            <Text style={[styles.normalText, { left: 4 }]}>
              {eventProperties?.intermission} {t('min')}
            </Text>
          </View>
          <Spacer spacing={8} />
        </>
      ) : null}
      {eventProperties?.accessibility !== 0 ? (
        <>
          <View style={styles.sectionContainer}>
            <View style={styles.row}>
              <MoreIcons name={'accessibility'} size={24} />
              <Spacer spacing={4} horizontal />
              <Text style={styles.semiboldText}>{t('Accessibility')}</Text>
            </View>
            <Spacer spacing={4} />
            {Object.values(ACCESSIBILITY_OPTIONS)
              .filter((option) => eventProperties?.accessibility & option.bit)
              .map((result) => (
                <View key={result.id} style={{ flexDirection: 'row' }}>
                  <MoreIcons name={'check'} color={Theme.colors.green[500]} size={24} />
                  <Spacer spacing={4} horizontal />
                  <Text style={styles.normalText}>
                    {t(result.text)}
                  </Text>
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
          {eventProperties?.hasSeats ? t('Available') : t('Not available')}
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
          {eventProperties?.hasParking ? t('Available') : t('Not available')}
        </Text>
      </View>
      {eventProperties?.accessInfo ? (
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
      {eventProperties?.venueMapUrl ? (
        <View style={styles.sectionContainer}>
          <View style={styles.row}>
            <MoreIcons name={'location-marker'} size={24} />
            <Spacer spacing={4} horizontal />
            <Text style={styles.semiboldText}>{t('Venue location')}</Text>
          </View>
          <Spacer spacing={4} />
          <VenueMapWebView venueMapUrl={eventProperties.venueMapUrl} />
        </View>
      ) : null}
    </DrawerContent>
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

export default UsefulInformation;
