import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, SectionList, SectionListRenderItem, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Theme } from '@theme';
import SearchHeader from './SearchHeader';
import SectionHeader from './SectionHeader';
import Separator from '../../Separator';
import { getSectionedCountries } from './dataUtil';

const countries = getSectionedCountries();

const AnimatedSectionList = Animated.createAnimatedComponent(SectionList);

const ItemSeparatorComponent = () => <Separator margin={16} />;

export default function CountriesList({
  selected,
  onSelectCountry,
}: {
  selected?: { name: string; dialCode: string; countryCode: string };
  onSelectCountry?: (country: { name: string; dialCode: string; countryCode: string }) => void;
}) {
  const [searchText, setSearchText] = useState<string>();
  const visible = useSharedValue(true);
  const translateY = useSharedValue(0);
  const top = useSharedValue(50);
  const lastContentOffset = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      if (lastContentOffset.value > event.contentOffset.y) {
        translateY.value = 0;
        top.value = 50;
        visible.value = true;
      } else if (lastContentOffset.value < event.contentOffset.y) {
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
      data: {
        name: string;
        dialCode: string;
        countryCode: string;
      }[];
    }[] = [];

    if (searchText) {
      const filteredByTitle = countries.filter((c) => c.title === searchText[0]);

      filteredCountries.push(
        ...filteredByTitle.map((d) => ({
          ...d,
          data: d.data.filter((a) => a.name.includes(searchText)),
        })),
      );
      return filteredCountries;
    }

    return countries;
  }, [searchText]);

  const onPressItem = useCallback(
    (item: { name: string; dialCode: string; countryCode: string }) => {
      onSelectCountry && onSelectCountry(item);
    },
    [onSelectCountry],
  );

  // @ts-expect-error
  const renderItem:
    | SectionListRenderItem<unknown, unknown>
    | SharedValue<SectionListRenderItem<unknown, unknown> | undefined>
    | undefined = ({ item }: { item: { name: string; dialCode: string; countryCode: string } }) => (
    <Pressable style={styles.itemContainer} onPress={() => onPressItem(item)}>
      <Text style={styles.dialCode}>{item.dialCode}</Text>
      <Text style={styles.country}>{item.name}</Text>
    </Pressable>
  );

  return (
    <>
      <Animated.View style={[styles.headerContainer, animatedSearchStyles]}>
        <SearchHeader onChangeText={(txt) => setSearchText(txt)} />
      </Animated.View>
      <Animated.View style={animatedListStyles} />
      {selected && (
        <View style={styles.selectedContainer}>
          <SectionHeader section={{ title: 'Current' }} />
          <View style={styles.itemContainer}>
            <Text style={styles.dialCode}>{selected.dialCode}</Text>
            <Text style={styles.country}>{selected.name}</Text>
          </View>
        </View>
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
      />
    </>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    paddingVertical: 8,
    position: 'absolute',
    width: '100%',
  },
  itemContainer: {
    width: '100%',
    flexDirection: 'row',
  },
  dialCode: {
    width: '20%',
    paddingRight: 16,
    fontFamily: 'AvertaPE-Regular',
    fontSize: 16,
    lineHeight: 24,
    color: Theme.colors.purple[500],
  },
  country: {
    paddingRight: 16,
    fontFamily: 'AvertaPE-Regular',
    fontSize: 16,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
  },
  selectedContainer: {
    paddingBottom: 16,
  },
  selectedCountry: {
    fontSize: 14,
    lineHeight: 24,
    fontFamily: 'AvertaPE-Regular',
    color: Theme.colors.darkBlue[900],
    paddingVertical: 16,
  },
});
