import React, { useMemo, useRef, useState } from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { ActionSheetRef } from 'react-native-actions-sheet';

import { useEventStore } from '@store';
import { getSelectedAreas } from '../../helpers/search';

import { IconButton } from '@components/buttons';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import RegionSheet from './RegionSheet';
import VenueSheet from './VenueSheet';

import { Theme } from '@theme';

const LocationFilter = ({ onPress }) => {
  const t = useT();
  const regionRef = useRef<ActionSheetRef>(null);
  const venueRef = useRef<ActionSheetRef>(null);
  const { setValue, watch } = useFormContext();
  const { venues } = useEventStore();
  const areas = watch('selectedAreas');
  const selectedVenueIds = watch('selectedVenueIds');
  const selectedNearMe = watch('selectedNearMe');
  const selectedAreas = useMemo(() => getSelectedAreas(areas, venues), [areas, venues]);

  const onDismissRegionSheet = () => {
    regionRef.current?.hide();
  };

  const onRegionPress = () => {
    regionRef.current?.show();
  };

  const onDismissVenueSheet = () => {
    venueRef.current?.hide();
  };

  const onVenuePress = () => {
    venueRef.current?.show();
  };

  const PressableSection = ({
    title,
    selectedValue,
    hasPressable = true,
    onPress,
  }: {
    title: string;
    selectedValue: string;
    hasPressable?: boolean;
    onPress: () => void;
  }) => {
    return (
      <View key={title}>
        <Spacer spacing={16} />
        <Pressable style={[styles.row, { justifyContent: 'space-between' }]} onPress={onPress}>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.row}>
            <Text style={styles.title}>{selectedValue}</Text>
            {hasPressable ? (
              <>
                <Spacer spacing={4} horizontal />
                <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
              </>
            ) : null}
          </View>
        </Pressable>
      </View>
    );
  };

  const LocationChip = ({ id, area, field }) => (
    <Pressable
      style={styles.filterChip}
      key={area}
      onPress={() => {
        const value = field === 'selectedAreas' ? selectedAreas : selectedVenueIds;
        const newValue = value.filter((v) => (field === 'selectedAreas' ? v !== area : v !== id));
        setValue(field, newValue, { shouldDirty: true });
      }}
    >
      <Text style={styles.label} numberOfLines={1}>
        {area}
      </Text>
      <MoreIcons name="cross" size={16} />
    </Pressable>
  );

  return (
    <>
      <View>
        <Spacer spacing={8} />
        <Pressable style={styles.inputContainer} onPress={onPress}>
          <MoreIcons name="search" size={24} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.input}>{t('Search location')}</Text>
        </Pressable>
        <PressableSection
          title={t('Regions')}
          onPress={onRegionPress}
          selectedValue={
            areas.length > 0
              ? selectedAreas.length === 1
                ? t('{selected} selected_single', { selected: selectedAreas.length })
                : t('{selected} selected_multiple', { selected: selectedAreas.length })
              : null
          }
        />
        <Spacer spacing={16} />
        <Divider />
        <PressableSection
          title={t('Venues')}
          onPress={onVenuePress}
          selectedValue={
            selectedVenueIds.length > 0
              ? selectedVenueIds.length === 1
                ? t('{selected} selected_single', { selected: selectedVenueIds.length })
                : t('{selected} selected_multiple', { selected: selectedVenueIds.length })
              : null
          }
        />
        {selectedAreas.length > 0 || selectedVenueIds.length > 0 || selectedNearMe ? (
          <View>
            <Spacer spacing={16} />
            <Spacer spacing={8} />
            <View style={styles.chipsContainer}>
              {selectedNearMe ? (
                <Pressable
                  style={styles.filterChip}
                  onPress={() => {
                    setValue('selectedNearMe', false, { shouldDirty: true });
                    setValue('userCoords', null, { shouldDirty: true });
                  }}
                >
                  <Text style={styles.label} numberOfLines={1}>
                    {t('Near me')}
                  </Text>
                  <MoreIcons name="cross" size={16} />
                </Pressable>
              ) : null}
              {selectedAreas.map((area: string) => (
                <LocationChip key={area} area={area} field={'selectedAreas'} />
              ))}
              {selectedVenueIds.map((area: string) => (
                <LocationChip key={area} id={area} area={venues.byId[area]?.name} field={'selectedVenueIds'} />
              ))}
            </View>
          </View>
        ) : null}
      </View>
      <RegionSheet ref={regionRef} onDismiss={onDismissRegionSheet} />
      <VenueSheet ref={venueRef} onDismiss={onDismissVenueSheet} />
    </>
  );
};

const styles = StyleSheet.create({
  inputContainer: {
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
    height: 32,
  },
  input: {
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingVertical: 0,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.purple[50],
    borderColor: Theme.colors.purple[500],
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 8,
    marginRight: 8,
    height: 25,
    maxWidth: '100%',
  },
  label: {
    flexShrink: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    includeFontPadding: false,
    lineHeight: 16,
    marginRight: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
});

export default LocationFilter;
