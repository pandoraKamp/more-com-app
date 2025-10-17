import React, { useMemo, useState } from 'react';
import { View, StyleSheet, Dimensions, FlatList, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';

import SelectedItem from '@screens/Profile/MyProfile/components/CountriesList/SelectedItem';
import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';

import { getCountries } from '../../constants/home';
import Item from '@screens/Profile/MyProfile/components/CountriesList/Item';
import { useEventStore, useUserStore } from '@store';
import { Country } from '@types';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { Theme } from '@theme';

type CountrySelectProps = {
  onDismiss: () => void;
};

const CountrySelect = (props: CountrySelectProps) => {
  const t = useT();
  const { onDismiss } = props;
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? top + bottom : 32;
  const { selectedCountry, setSelectedCountry } = useUserStore();
  const [selectedCountryLocal, setSelectedCountryLocal] = useState<Country>(selectedCountry);
  const { resetStore } = useEventStore();
  const countries = useMemo(() => getCountries(t), [t]);

  const selected = useMemo(() => {
    return countries.find((country) => country.countryCode === selectedCountry);
  }, [countries, selectedCountry]);

  const countryList = useMemo(() => {
    return countries.filter((country) => country.countryCode !== selectedCountry);
  }, [countries, selectedCountry]);

  const onPressItem = (item: string) => {
    setSelectedCountryLocal(item);
  };

  const onDismissCountryModal = () => {
    onDismiss();
  };
  const onConfirmCountryModal = () => {
    if (selectedCountryLocal.countryCode !== selectedCountry) {
      setSelectedCountry(selectedCountryLocal);
      resetStore();
    }
    onDismiss();
  };

  const renderItem = useMemo(
    () =>
      ({ item }: { item: Country }) => {
        return (
          <Item
            item={item}
            selected={item.countryCode === selectedCountryLocal}
            onPress={() => onPressItem(item?.countryCode)}
          />
        );
      },
    [countries, selectedCountryLocal],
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
      if (!selected) return null;
      return (
        <>
          <SelectedItem
            item={selected}
            selected={selected.countryCode === selectedCountryLocal}
            title={t('Selected')}
          />
          <Spacer spacing={16} />
        </>
      );
    },
    [selectedCountryLocal],
  );

  return (
    <View style={[styles.container, { height: screenHeight - extraHeight }]}>
      <BottomSheetHeader title={t('Choose country')} onClose={onDismissCountryModal} onDone={onConfirmCountryModal} />
      <FlatList
        data={countryList}
        ListHeaderComponent={Header}
        renderItem={renderItem}
        ItemSeparatorComponent={Separator}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    backgroundColor: Theme.colors.white,
  },
  indicator: {
    backgroundColor: 'white',
  },
});

export default CountrySelect;
