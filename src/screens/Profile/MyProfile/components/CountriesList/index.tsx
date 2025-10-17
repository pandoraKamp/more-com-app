import React, { useCallback, useMemo, useState } from 'react';
import { SectionList, SectionListRenderItem, StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import SearchHeader from './SearchHeader';
import SectionHeader from './SectionHeader';
import Separator from '../../Separator';
import SelectedItem from './SelectedItem';
import { getCountries, getSectionedCountries } from './dataUtil';
import Item from './Item';
import Spacer from '@components/Spacer';
import { Country } from '@types';
import { useT } from '@transifex/react';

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

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const diff = event.contentOffset.y - lastContentOffset.value;
      const threshold = 5; // Minimum scroll distance to trigger animation

      if (diff < -threshold && !visible.value) {
        // Scrolling up - show header
        cancelAnimation(translateY);
        cancelAnimation(top);
        translateY.value = 0;
        top.value = 50;
        visible.value = true;
      } else if (diff > threshold && visible.value) {
        // Scrolling down - hide header
        cancelAnimation(translateY);
        cancelAnimation(top);
        translateY.value = -50;
        top.value = -16;
        visible.value = false;
      }
      lastContentOffset.value = event.contentOffset.y;
    },
  });

  const animatedSearchStyles = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: withTiming(translateY.value, {
            duration: 500,
            easing: Easing.inOut(Easing.quad),
            reduceMotion: ReduceMotion.System,
          }),
        },
      ],
    };
  });

  const animatedListStyles = useAnimatedStyle(() => {
    return {
      marginTop: withTiming(top.value, {
        duration: 500,
        easing: Easing.inOut(Easing.quad),
        reduceMotion: ReduceMotion.System,
      }),
    };
  });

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
  return (
    <>
      <Animated.View style={[styles.headerContainer, animatedSearchStyles]}>
        <SearchHeader onChangeText={(txt) => setSearchText(txt)} value={searchText} />
      </Animated.View>
      <Animated.View style={animatedListStyles} />
      {initialCountry && (
        <SelectedItem
          item={initialCountry}
          selected={initialCountry?.dialCode === selected?.dialCode}
          hasAreaCodes={hasAreaCodes}
        />
      )}
      <AnimatedSectionList
        sections={countriesData}
        renderItem={renderItem}
        // @ts-expect-error
        renderSectionHeader={SectionHeader}
        ItemSeparatorComponent={ItemSeparatorComponent}
        // @ts-expect-error
        keyExtractor={(item) => item.name}
        initialNumToRender={1}
        onScroll={scrollHandler}
        scrollEventThrottle={15}
        bounces={false}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
      />
      <Spacer spacing={32} />
    </>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingVertical: 8,
    position: 'absolute',
    width: '100%',
  },
});
