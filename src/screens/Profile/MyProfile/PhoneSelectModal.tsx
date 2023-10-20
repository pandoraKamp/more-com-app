import { IconButton } from '@components/buttons';
import React, { useRef, useState } from 'react';
import {
  Text,
  View,
  Modal,
  SectionList,
  SectionListRenderItem,
  TextInput,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import Separator from './Separator';
import { Theme } from '@theme';
import { MoreIcons } from '@components/icons';

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  withTiming,
  Easing,
  ReduceMotion,
} from 'react-native-reanimated';

const countriesFile = require('../../../../countries.json') as {
  name: string;
  dialCode: string;
  countryCode: string;
}[];

const countriesMap = countriesFile.reduce((accumulator, current) => {
  const isSet = accumulator.has(current.name[0]);

  if (isSet) {
    accumulator.get(current.name[0])?.push(current);
  } else {
    accumulator.set(current.name[0], [current]);
  }

  return accumulator;
}, new Map<string, { name: string; dialCode: string; countryCode: string }[]>());

const SectionHeader = ({ section }) => (
  <Text
    style={{
      fontSize: 14,
      lineHeight: 24,
      fontFamily: 'AvertaPE-Regular',
      color: Theme.colors.darkBlue[900],
      paddingVertical: 16,
    }}
  >
    {section.title}
  </Text>
);

const ItemSeparatorComponent = () => <Separator margin={16} />;

const renderItem:
  | SectionListRenderItem<{
      name: string;
      dialCode: string;
      countryCode: string;
    }>
  | undefined = ({ item }) => (
  <View style={{ width: '100%', flexDirection: 'row' }}>
    <Text
      style={{
        width: '20%',
        paddingRight: 16,
        fontFamily: 'AvertaPE-Regular',
        fontSize: 16,
        lineHeight: 24,
        color: Theme.colors.purple[500],
      }}
    >
      {item.dialCode}
    </Text>
    <Text
      style={{
        paddingRight: 16,
        fontFamily: 'AvertaPE-Regular',
        fontSize: 16,
        lineHeight: 24,
        color: Theme.colors.darkBlue[900],
      }}
    >
      {item.name}
    </Text>
  </View>
);

const SearchHeader = () => {
  const inputRef = useRef<TextInput>();

  return (
    <View
      style={{
        flexDirection: 'row',
        flex: 1,
        borderRadius: 8,
        borderColor: Theme.colors.darkBlue[900],
        borderWidth: 1,
        paddingHorizontal: 8,
        height: 32,
      }}
    >
      <View style={{ flexDirection: 'row', flex: 1 }}>
        <MoreIcons
          name="search"
          size={24}
          color={Theme.colors.darkBlue[900]}
          style={{ paddingVertical: 4, paddingRight: 4 }}
        />
        <TextInput
          ref={inputRef}
          placeholder="Search"
          placeholderTextColor={Theme.colors.darkBlue[300]}
          style={{ color: Theme.colors.darkBlue[900], paddingVertical: 4, flex: 1 }}
        />
      </View>
      <View style={{ paddingVertical: 4, paddingLeft: 4 }}>
        <IconButton name="hide" size={20} color="black" />
      </View>
    </View>
  );
};

const AnimatedSectionList = Animated.createAnimatedComponent(SectionList);

const CountriesList = ({
  countries,
  onScroll,
}: {
  countries: {
    title: string;
    data: {
      name: string;
      dialCode: string;
      countryCode: string;
    }[];
  }[];
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
}) => {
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
        top.value = 0;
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

  return (
    <>
      <Animated.View style={[{ paddingVertical: 8, position: 'absolute', width: '100%' }, animatedSearchStyles]}>
        <SearchHeader />
      </Animated.View>
      <AnimatedSectionList
        style={animatedListStyles}
        sections={countries}
        renderItem={renderItem}
        renderSectionHeader={SectionHeader}
        ItemSeparatorComponent={ItemSeparatorComponent}
        keyExtractor={(item) => item.name}
        initialNumToRender={1}
        onScroll={scrollHandler}
        scrollEventThrottle={15}
        bounces={false}
        stickySectionHeadersEnabled={false}
      />
    </>
  );
};

export default function PhoneSelectModal({ isVisible, onClose }: { isVisible: boolean; onClose: () => void }) {
  const [selectedPrefix, setSelectedPrefix] = useState<string>();

  const sectionedCountries = Array.from(countriesMap.keys()).map((key) => ({
    title: key,
    data: countriesMap.get(key) ?? [],
  }));

  return (
    <Modal
      visible={isVisible}
      onDismiss={onClose}
      presentationStyle="formSheet"
      transparent={false}
      animationType="slide"
      onResponderEnd={onClose}
    >
      <View style={{ paddingHorizontal: 16, paddingBottom: 50, flex: 1 }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingVertical: 36,
            backgroundColor: 'white',
            zIndex: 100,
          }}
        >
          <IconButton name="hide" size={20} color="black" onPress={onClose} />
          <Text>Choose your country code</Text>
          <View style={{ width: 20, height: 20 }} />
        </View>
        <View>
          <CountriesList countries={sectionedCountries} />
        </View>
      </View>
    </Modal>
  );
}
