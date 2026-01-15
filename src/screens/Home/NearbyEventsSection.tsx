import React, { useMemo, useCallback } from 'react';
import { FlatList, View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import { MoreIcons } from '@components/icons';

import { useNearbyEvents } from '../../hooks/useNearbyEvents';
import { useEventStore, useUserStore } from '@store';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import HomeCard from './HomeCard';
import FastImage from 'react-native-fast-image';

type NearbyEventsSectionProps = {
  onPressHeart: (id: number) => void;
  isLoading: boolean;
};

const left_blur = require('../../../assets/images/left_blur.png');
const  right_blur = require('../../../assets/images/right_blur.png');

const LocationPermissionBanner = ({ onRequestPermission }: { onRequestPermission: () => void }) => {
  const t = useT();

  return (
    <>
      <View style={styles.bannerContainer}>
        <View style={styles.bannerContent}>
          {/* @ts-ignore */}
          <MoreIcons name="map-marker-radius" size={24} color={Theme.colors.purple[500]} />
          <View style={styles.bannerTextContainer}>
            <Text style={styles.bannerTitle}>{t('Enable Location')}</Text>
            <Text style={styles.bannerSubtitle}>
              {t('Allow location access to see events happening near you')}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.bannerButton} onPress={onRequestPermission}>
          <Text style={styles.bannerButtonText}>{t('Enable')}</Text>
        </TouchableOpacity>
      </View>
      <Spacer spacing={24} />
    </>
  );
};

const NearbyEventsSection = (props: NearbyEventsSectionProps) => {
  const { onPressHeart, isLoading: eventsLoading } = props;
  const { selectedLanguage, selectedCountry } = useUserStore();
  const { events, favourites } = useEventStore.getState();
  const {
    nearbyEvents,
    loading,
    hasLocationPermission,
    requestPermission,
  } = useNearbyEvents();

  const renderItem = useCallback(
    ({ item }: { item: string }) => {
      // Get fresh state inside render to avoid stale closures
      const event = events.byId[item];
      if (!event) return null;

      const isFav = favourites.ids?.some((id: number) => id?.toString() === item.toString());

      return (
        <HomeCard
          id={item}
          imageUrl={event.imageUrl}
          title={event.name}
          dates={event.dates || []}
          venue={event.venue}
          isFavorite={isFav}
          isLoading={false}
          onPressHeart={onPressHeart}
          url={`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${event.redirectUrl}`}
        />
      );
    },
    [onPressHeart, selectedCountry, selectedLanguage, favourites, events],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={8} horizontal />;
    },
    [],
  );

  const HeaderFooter = useMemo(
    () => () => {
      return <Spacer spacing={16} horizontal />;
    },
    [],
  );

  // Show banner if location permission is denied
  if (hasLocationPermission === false) {
    return <LocationPermissionBanner onRequestPermission={requestPermission} />;
  }

  // Show loading skeleton if still checking permission or loading
  if (loading || eventsLoading || hasLocationPermission === null) {
    return (
      <View style={{ flexDirection: 'row' }}>
        <HeaderFooter />
        <HomeCard isLoading={true} />
        <Separator />
        <HomeCard isLoading={true} />
        <Separator />
        <HomeCard isLoading={true} />
        <Spacer spacing={24} />
      </View>
    );
  }

  // Don't render section at all if no nearby events found
  if (!nearbyEvents || nearbyEvents.length === 0) {
    return null;
  }

  // Extract event IDs from nearbyEvents for the FlatList (convert to strings to match events.byId structure)
  const eventIds = nearbyEvents.map((event) => event.eventId.toString());

  return (
    <>
      <FastImage
        source={left_blur}
        style={styles.leftBlur}
        resizeMode={FastImage.resizeMode.cover}
      />
      <FastImage
        source={right_blur}
        style={styles.rightBlur}
        resizeMode={FastImage.resizeMode.cover}
      />
      <FlatList
        data={eventIds}
        renderItem={renderItem}
        keyExtractor={(item) => `nearby-event-${item}`}
        horizontal
        showsHorizontalScrollIndicator={false}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={HeaderFooter}
        ListHeaderComponent={HeaderFooter}
      />
      <Spacer spacing={24} />
    </>
  );
};

const styles = StyleSheet.create({
  bannerContainer: {
    marginHorizontal: 16,
    backgroundColor: Theme.colors.purple[50],
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.colors.purple[200],
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  bannerTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.grey[900],
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 14,
    color: Theme.colors.grey[600],
    lineHeight: 20,
  },
  bannerButton: {
    backgroundColor: Theme.colors.purple[500],
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  bannerButtonText: {
    color: Theme.colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  leftBlur: { width: 200, height: 350, left: 0, top: -40, position: 'absolute' },
  rightBlur: { width: 280, height: 300, right: 0, top: 0, position: 'absolute' },
});

export default NearbyEventsSection;
