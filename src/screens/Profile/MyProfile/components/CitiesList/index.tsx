import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useUserStore } from '@store';

import SearchHeader from '../CountriesList/SearchHeader';
import SectionHeader from '../CountriesList/SectionHeader';
import Separator from '../../Separator';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { City } from '@types';
import { Theme } from '@theme';
import Divider from '@components/Divider';

function SelectedCityItem({ city, selected }: { city: City; selected: boolean }) {
  const t = useT();
  return (
    <View style={styles.selectedContainer}>
      <SectionHeader section={{ title: t('Current') }} />
      <View style={styles.itemContainer}>
        <Text style={styles.cityName}>{city.name}</Text>
        {selected ? <MoreIcons name="check" size={24} color={Theme.colors.purple[500]} /> : null}
      </View>
    </View>
  );
}

const getSectionedCities = (cities: City[]) => {
  const map = cities.reduce((acc, city) => {
    const letter = city.name[0]?.toUpperCase() ?? '#';
    if (acc.has(letter)) acc.get(letter)!.push(city);
    else acc.set(letter, [city]);
    return acc;
  }, new Map<string, City[]>());

  return Array.from(map.keys())
    .sort((a, b) => a.localeCompare(b))
    .map((key) => ({ title: key, data: map.get(key) ?? [] }));
};

export default function CitiesList({
  selectedCode,
  onSelectCity,
}: {
  selectedCode?: string;
  onSelectCity?: (city: City) => void;
}) {
  const t = useT();
  const [searchText, setSearchText] = useState<string>();
  const cities = useUserStore((state) => state.cities);
  const selectedCity = useUserStore((state) => state.selectedCity);

  const normalize = (str: string) =>
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const sectionsData = useMemo(() => {
    const source = searchText ? cities?.filter((city) => normalize(city.name).includes(normalize(searchText))) : cities;
    return getSectionedCities(source ?? []);
  }, [cities, searchText]);

  const sectionsWithData = useMemo(() => {
    const total = sectionsData.reduce((sum, s) => sum + s.data.length, 0);
    return total === 0 ? [] : sectionsData;
  }, [sectionsData]);

  const renderItem = useCallback(
    ({ item }: { item: City }) => (
      <Pressable style={styles.itemContainer} onPress={() => onSelectCity?.(item)}>
        <Text style={styles.cityName}>{item.name}</Text>
        {item.code === selectedCode ? <MoreIcons name="check" size={24} color={Theme.colors.purple[500]} /> : null}
      </Pressable>
    ),
    [selectedCode, onSelectCity],
  );

  const EmptyState = useCallback(
    () => (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          {searchText ? t(`No matches for '${searchText}'`) : t('No cities available')}
        </Text>
      </View>
    ),
    [searchText, t],
  );

  const Header = useCallback(() => {
    return selectedCity ? <SelectedCityItem city={selectedCity} selected={selectedCity.code === selectedCode} /> : null;
  }, [selectedCity, selectedCode]);

  const Footer = () => <Spacer spacing={74} />;

  const renderSectionHeader = useCallback(
    ({ section }) =>
      section.data.length > 0 ? (
        <>
          <Spacer spacing={16} />
          {section.title !== sectionsWithData[0]?.title && <Divider />}
          <Spacer spacing={16} />
          <SectionHeader section={section as { title: string }} />
        </>
      ) : null,
    [sectionsData],
  );

  return (
    <View style={{ height: '100%' }}>
      <View style={styles.headerContainer}>
        <SearchHeader onChangeText={(txt) => setSearchText(txt)} value={searchText} />
        <Spacer spacing={16} />
      </View>
      <SectionList
        sections={sectionsWithData}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        ListHeaderComponent={sectionsWithData.length > 0 ? Header : undefined}
        keyExtractor={(item) => item.code}
        ItemSeparatorComponent={() => <Separator margin={16} />}
        ListEmptyComponent={EmptyState}
        ListFooterComponent={Footer}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        bounces={false}
        stickySectionHeadersEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    position: 'absolute',
    width: '100%',
    backgroundColor: Theme.colors.white,
    zIndex: 100,
  },
  listContent: {
    top: 48,
  },
  itemContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cityName: {
    paddingRight: 16,
    fontFamily: 'AvertaPE-Regular',
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
  },
  emptyContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  emptyText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
  },
  selectedContainer: {
    paddingBottom: 16,
    marginTop: 16,
  },
});
