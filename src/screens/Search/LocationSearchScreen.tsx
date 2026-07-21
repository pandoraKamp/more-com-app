import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { Platform, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import Header from '@screens/Profile/Header';
import Container from '@components/Container';
import Geolocation from 'react-native-geolocation-service';
import { useController, useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';
import { requestLocationPermission } from '../../helpers/permissions';

import SearchBox from './SearchBox';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import Divider from '@components/Divider';

import { Theme } from '@theme';

const LocationSearchScreen = ({ navigation }: any) => {
  const t = useT();
  const searchInputRef = useRef<TextInput>(null);
  const { venueAreas, venues } = useEventStore();
  const [searchPhrase, setSearchPhrase] = useState<string>(null);
  const { control } = useFormContext();
  const {
    field: { value, onChange },
  } = useController({ name: 'selectedAreas', control });
  const {
    field: { value: venueValue, onChange: onChangeVenue },
  } = useController({ name: 'selectedVenueIds', control });
  const {
    field: { value: hasSelectedNearMe, onChange: onChangeNearMe },
  } = useController({ name: 'selectedNearMe', control });
  const {
    field: { onChange: onChangeUserCoords },
  } = useController({ name: 'userCoords', control });

  const normalize = (str: string) =>
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  useEffect(() => {
    searchInputRef?.current?.focus();
  }, [searchInputRef]);

  useEffect(() => {
    const lowerSearch = searchPhrase?.toLowerCase() || '';

    const regionMatches = venueAreas.ids
      .filter((areaId) => normalize(areaId).toLowerCase().includes(lowerSearch))
      .map((areaId) => ({ id: areaId, name: areaId }));

    const citySections = venueAreas.ids
      .map((areaId) => {
        const matchingCities = venueAreas.byId[areaId]?.cityIds?.filter((cityId) =>
          cityId.toLowerCase().includes(lowerSearch),
        );
        if (!matchingCities?.length) return null;
        return {
          id: `2-${areaId}`,
          title: `${t('Region')} | ${areaId}`,
          data: matchingCities.map((cityId) => ({ id: cityId, name: cityId })),
        };
      })
      .filter(Boolean);

    const venueMatches = !searchPhrase
      ? venues.ids.map((venueId) => ({
          id: venueId,
          name: venues.byId[venueId]?.name || '',
        }))
      : venues.ids
          .filter((venueId) => venues.byId[venueId]?.name?.toLowerCase().includes(lowerSearch))
          .map((venueId) => ({
            id: venueId,
            name: venues.byId[venueId]?.name || '',
          }));

    const venueSection = {
      id: 3,
      title: t('Venues'),
      data: venueMatches,
    };

    const filtered = [
      ...(regionMatches.length > 0 ? [{ id: 1, title: t('Regions'), data: regionMatches }] : []),
      ...citySections,
      ...(venueSection.data.length > 0 ? [venueSection] : []),
    ];

    setFilteredAreas(filtered as any);
  }, [searchPhrase, venueAreas, venues]);

  const isRequestingLocation = useRef(false);

  const getUserLocation = async () => {
    if (isRequestingLocation.current) return;
    isRequestingLocation.current = true;
    try {
      Geolocation.getCurrentPosition(
        (position) => {
          onChangeNearMe(!hasSelectedNearMe);
          onChangeUserCoords({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          navigation.goBack();
        },
        (error) => {
          console.log(error.code, error.message);
          isRequestingLocation.current = false;
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );
    } catch (error) {
      console.log('Error getting location from Huawei HMS:', error);
      isRequestingLocation.current = false;
    }
  };

  const venueSections = [
    {
      id: 1,
      title: t('Regions'),
      data: venueAreas.ids.map((areaId) => ({
        id: areaId,
        name: areaId,
      })),
    },
    ...venueAreas.ids
      .map((areaId) => {
        const cityIds = venueAreas.byId[areaId]?.cityIds ?? [];
        return {
          id: `2-${areaId}`,
          title: `${t('Region')} | ${areaId}`,
          data: cityIds.map((cityId) => ({
            id: cityId,
            name: cityId,
          })),
        };
      })
      .filter((section) => section.data.length > 0),
    {
      id: 3,
      title: t('Venues'),
      data: venues.ids.map((venueId) => ({
        id: venueId,
        name: venues.byId[venueId]?.name || '',
      })),
    },
  ];

  const [filteredAreas, setFilteredAreas] = useState(venueSections);

  const renderItem = (id, item) => (
    <Pressable
      onPress={() => {
        const newValue = id === 3 ? [...new Set([...venueValue, item.id])] : [...new Set([...value, item.id])];
        id === 3 ? onChangeVenue(newValue) : onChange(newValue);
        navigation.goBack();
      }}
      style={({ pressed }) => [styles.locationContainer, pressed && { opacity: 0.6 }]}
    >
      <MoreIcons name={id === 3 ? 'hotel' : 'location-marker'} size={24} />
      <Spacer spacing={4} horizontal />
      <Text style={styles.locationTitle}>{item.name}</Text>
    </Pressable>
  );

  const renderSection = ({ section: { title } }: { section: { title: string } }) => (
    <>
      <Divider />
      <Spacer spacing={8} />
      <Text style={styles.sectionHeader}>{title}</Text>
      <Spacer spacing={4} />
    </>
  );

  const ListEmptyComponent = useMemo(
    () => (
      <View style={styles.emptyContainer}>
        <Text style={styles.title}>{t('No results found')}</Text>
      </View>
    ),
    [],
  );

  const Footer = useMemo(() => <Spacer spacing={16} />, []);

  return (
    <Container containerStyle={styles.container}>
      <Header title={t('Search location')} canGoBack={true} />
      <SearchBox
        ref={searchInputRef}
        searchPhrase={searchPhrase}
        setSearchPhrase={setSearchPhrase}
        placeholder={'Search location'}
        hasBackButton={false}
      />
      <Spacer spacing={16} />
      <Pressable
        onPress={() => requestLocationPermission(getUserLocation, undefined, true)}
        style={({ pressed }) => [styles.locationContainer, pressed && { opacity: 0.6 }]}
      >
        <MoreIcons name="gps-1" size={24} color={Theme.colors.darkBlue[900]} />
        <Text style={styles.title}>{t('Your current location')}</Text>
      </Pressable>
      <SectionList
        style={{ flex: 1, paddingTop: 8 }}
        sections={filteredAreas}
        keyExtractor={(item) => `${item.id}-${item.name}}`}
        renderItem={({ item, section }) => renderItem(section.id, item)}
        renderSectionHeader={renderSection}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={ListEmptyComponent}
        ListFooterComponent={Footer}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.white },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    paddingLeft: 2,
  },
  sectionHeader: {
    color: Theme.colors.grey[700],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
  locationTitle: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  locationContainer: { flexDirection: 'row', alignItems: 'center', paddingTop: 4, paddingBottom: 8 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 16 },
});

export default LocationSearchScreen;
