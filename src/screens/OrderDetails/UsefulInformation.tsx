import { StyleSheet, Text, View, Linking, ScrollView, Platform, Dimensions } from 'react-native';
import RenderHTML from 'react-native-render-html';
import { useT } from '@transifex/react';
import WebView from 'react-native-webview';
import { useQuery } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';

import { useOrdersStore } from '@store';
import { getEventProperties } from '@api';
import { mapEventProperties } from '../../mappings/getOrderDetails';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import UsefulInformationSkeleton from './UsefulInformationSkeleton';

import { Theme } from '@theme';
import { ACCESSIBILITY_OPTIONS } from '../../constants/search';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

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

  const handleWebViewNavigation = (request: any) => {
    // If user clicks "Open in Google Maps" or any external link
    if (request.url !== 'about:blank' && !request.url.includes('google.com/maps/embed')) {
      Linking.openURL(request.url);
      return false; // Prevent WebView from navigating
    }
    return true; // Allow WebView to load the embedded map
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Text style={styles.semiboldText}>{t('Useful Information')}</Text>
      <Spacer spacing={16} />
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
                <View style={{ flexDirection: 'row' }}>
                  <MoreIcons name={'check'} color={Theme.colors.green[500]} size={24} />
                  <Spacer spacing={4} horizontal />
                  <Text style={styles.normalText} key={result.id}>
                    {result.text}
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
              source={{ html: decodeURIComponent(eventProperties.accessInfo) }}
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
      {eventProperties?.venueMapUrl && (
        <View style={styles.sectionContainer}>
          <View style={styles.row}>
            <MoreIcons name={'location-marker'} size={24} />
            <Spacer spacing={4} horizontal />
            <Text style={styles.semiboldText}>{t('Venue location')}</Text>
          </View>
          <Spacer spacing={4} />
          <View style={styles.mapContainer}>
            <WebView
              originWhitelist={['*']}
              source={{
                html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <style>
                body, html {
                  margin: 0;
                  padding: 0;
                  height: 100;
                  overflow: hidden;
                }
                iframe {
                  border: 0;
                  width: 100%;
                  height: 100;
                  display: block;
                }
              </style>
            </head>
            <body>
              <iframe
                src="${eventProperties?.venueMapUrl}"
                allowfullscreen>
              </iframe>
            </body>
          </html>
        `,
              }}
              style={styles.webView}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              scrollEnabled={false}
              onShouldStartLoadWithRequest={handleWebViewNavigation}
              onError={(syntheticEvent) => {
                const { nativeEvent } = syntheticEvent;
                console.warn('WebView error: ', nativeEvent);
              }}
              onLoad={() => console.log('WebView loaded')}
            />
          </View>
        </View>
      )}

      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </ScrollView>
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
  mapContainer: {
    height: 100,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});

export default UsefulInformation;
