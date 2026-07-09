import React, { useCallback, useMemo, useState } from 'react';
import { SectionList, SectionListRenderItem, StyleSheet, Text, View } from 'react-native';
import Animated, { SharedValue } from 'react-native-reanimated';
import { useT } from '@transifex/react';

import { getCountries, getSectionedCountries } from './dataUtil';

import SearchHeader from './SearchHeader';
import SectionHeader from './SectionHeader';
import Separator from '../../Separator';
import SelectedItem from './SelectedItem';
import Spacer from '@components/Spacer';
import Item from './Item';

import { Country } from '@types';
import { Theme } from '@theme';
import Divider from '@components/Divider';

const AnimatedSectionList = Animated.createAnimatedComponent(SectionList);

const ItemSeparatorComponent = () => <Separator margin={16} />;

export default function CountriesList({
  selected,
  onSelectCountry,
  hasAreaCodes,
}: {
  selected?: Country;
  onSelectCountry?: (country: Country) => void;
  hasAreaCodes: boolean;
}) {
  const t = useT();
  const [searchText, setSearchText] = useState<string>();
  const initialCountry = useMemo(() => selected, []);
  const translatedCountries = useMemo(() => getCountries(t), [t]);
  const countries = useMemo(() => getSectionedCountries(translatedCountries), [translatedCountries]);

  const normalize = (str: string) =>
    str
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  const countriesData = useMemo(() => {
    const filteredCountries: {
      title: string;
      data: Country[];
    }[] = [];

    if (searchText) {
      filteredCountries.push(
        ...countries.map((d) => ({
          ...d,
          data: d.data.filter((a) => {
            const enhancedDialCode = `+${a.dialCode}`;
            return (
              normalize(a.name).toLowerCase().includes(searchText.toLowerCase()) ||
              (hasAreaCodes && enhancedDialCode.includes(searchText.trim()))
            );
          }),
        })),
      );
      return filteredCountries;
    }

    return countries;
  }, [searchText, countries, hasAreaCodes]);

  const onPressItem = useCallback(
    (item: Country) => {
      onSelectCountry && onSelectCountry(item);
    },
    [onSelectCountry],
  );

  // @ts-expect-error
  const renderItem:
    | SectionListRenderItem<unknown, unknown>
    | SharedValue<SectionListRenderItem<unknown, unknown> | undefined>
    | undefined = ({ item }: { item: Country }) => (
    <Item
      item={item}
      onPress={onPressItem}
      selected={item?.countryCode === selected?.countryCode}
      hasAreaCodes={hasAreaCodes}
    />
  );

  const Header = useCallback(() => {
    return initialCountry ? (
      <SelectedItem
        item={initialCountry}
        selected={initialCountry?.dialCode === selected?.dialCode}
        hasAreaCodes={hasAreaCodes}
      />
    ) : null;
  }, [initialCountry]);

  const EmptyState = useCallback(() => {
    return (
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionHeader}>{t(`No matches for '${searchText}'`)}</Text>
      </View>
    );
  }, [searchText, t, initialCountry]);

  const sectionsWithData = useMemo(() => {
    // ensure we treat "no results" as [] so ListEmptyComponent shows
    const totalItems = countriesData.reduce((sum, sec) => sum + (sec.data?.length ?? 0), 0);
    return totalItems === 0 ? [] : countriesData;
  }, [countriesData]);

  const Footer = () => <Spacer spacing={74} />;

  const renderSectionHeader = useCallback(
    ({ section }) =>
      section.data && section.data.length > 0 ? (
        <>
          <Spacer spacing={16} />
          {section.title !== sectionsWithData[0]?.title && <Divider />}
          <Spacer spacing={16} />
          <SectionHeader section={section as unknown as { title: string }} />
        </>
      ) : null,
    [sectionsWithData],
  );

  return (
    <View style={{ height: '100%' }}>
      <View style={[styles.headerContainer]}>
        <SearchHeader onChangeText={(txt) => setSearchText(txt)} value={searchText} />
        <Spacer spacing={16} />
      </View>
      <SectionList
        sections={sectionsWithData}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        ListHeaderComponent={sectionsWithData.length > 0 ? Header : undefined}
        ItemSeparatorComponent={ItemSeparatorComponent}
        keyExtractor={(item) => item.name}
        initialNumToRender={1}
        scrollEventThrottle={15}
        bounces={false}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={{ top: 48 }}
        ListEmptyComponent={EmptyState}
        ListFooterComponent={Footer}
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
  sectionHeader: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
  },
});
