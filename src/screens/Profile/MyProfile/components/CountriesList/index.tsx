import React, { useCallback, useMemo, useState } from 'react';
import { SectionList, SectionListRenderItem, StyleSheet, View } from 'react-native';
import Animated, { SharedValue, useSharedValue } from 'react-native-reanimated';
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
  const visible = useSharedValue(true);
  const translateY = useSharedValue(0);
  const top = useSharedValue(50);
  const lastContentOffset = useSharedValue(0);
  const initialCountry = useMemo(() => selected, []);
  const translatedCountries = useMemo(() => getCountries(t), [t]);
  const countries = useMemo(() => getSectionedCountries(translatedCountries), [translatedCountries]);

  const countriesData = useMemo(() => {
    const filteredCountries: {
      title: string;
      data: Country[];
    }[] = [];

    if (searchText) {
      const filteredByTitle = countries.filter((c) => c.title === searchText[0]);

      filteredCountries.push(
        ...filteredByTitle.map((d) => ({
          ...d,
          data: d.data.filter((a) => a.name.toLowerCase().includes(searchText.toLowerCase())),
        })),
      );
      return filteredCountries;
    }

    return countries;
  }, [searchText, countries]);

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

  return (
    <>
      <View style={[styles.headerContainer]}>
        <SearchHeader onChangeText={(txt) => setSearchText(txt)} value={searchText} />
        <Spacer spacing={16} />
      </View>
      <AnimatedSectionList
        sections={countriesData}
        renderItem={renderItem}
        // @ts-expect-error
        renderSectionHeader={SectionHeader}
        ListHeaderComponent={Header}
        ItemSeparatorComponent={ItemSeparatorComponent}
        // @ts-expect-error
        keyExtractor={(item) => item.name}
        initialNumToRender={1}
        scrollEventThrottle={15}
        bounces={false}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={{ top: 48 }}
      />
      <Spacer spacing={32} />
    </>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    position: 'absolute',
    width: '100%',
    backgroundColor: Theme.colors.white,
    zIndex: 100,
  },
});
