import React, { forwardRef, useMemo } from 'react';
import { View, StyleSheet, Dimensions, FlatList, Platform } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';

import SelectedItem from '@screens/Profile/MyProfile/components/CountriesList/SelectedItem';
import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';

import { countries } from '../../constants/home';
import Item from '@screens/Profile/MyProfile/components/CountriesList/Item';
import { useEventStore, useUserStore } from '@store';
import { Country } from '@types';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

type CountrySelectModalProps = {
  isOpen: boolean;
  onDismiss: () => void;
};

const CountrySelectModal = forwardRef<ActionSheetRef, CountrySelectModalProps>((props, ref) => {
  const t = useT();
  const { isOpen, onDismiss } = props;
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? top + bottom : 32;
  const { selectedCountry, setSelectedCountry } = useUserStore();
  const { resetStore } = useEventStore();

  const selected = useMemo(() => {
    return countries.find((country) => country.countryCode === selectedCountry);
  }, [countries, isOpen]);

  const countryList = useMemo(() => {
    return countries.filter((country) => country.countryCode !== selectedCountry);
  }, [countries, isOpen]);

  const onPressItem = (item: string) => {
    setSelectedCountry(item);
    resetStore();
  };

  const renderItem = useMemo(
    () =>
      ({ item }: { item: Country }) => {
        return (
          <Item
            item={item}
            selected={item.countryCode === selectedCountry}
            onPress={() => onPressItem(item?.countryCode)}
          />
        );
      },
    [countries, selectedCountry],
  );

  const Separator = useMemo(
    () => () => {
      return (
        <>
          <Spacer spacing={16} />
          <Divider />
          <Spacer spacing={16} />
        </>
      );
    },
    [],
  );

  const Header = useMemo(
    () => () => {
      return (
        <>
          <SelectedItem item={selected} selected={selected.countryCode === selectedCountry} title={t('Selected')} />
          <Spacer spacing={16} />
        </>
      );
    },
    [selectedCountry, isOpen],
  );

  return (
    <ActionSheet
      ref={ref}
      gestureEnabled
      indicatorStyle={styles.indicator}
      onClose={onDismiss}
      containerStyle={styles.container}
    >
      <View style={[styles.container, { height: screenHeight - extraHeight }]}>
        <BottomSheetHeader title={t('Choose country')} onClose={onDismiss} onDone={onDismiss} />
        <FlatList
          data={countryList}
          ListHeaderComponent={Header}
          renderItem={renderItem}
          ItemSeparatorComponent={Separator}
        />
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
  },
  indicator: {
    backgroundColor: 'white',
  },
});

export default CountrySelectModal;
