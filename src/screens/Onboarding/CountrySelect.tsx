import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, Platform } from 'react-native';
import { BottomSheetFlatList as FlatList } from '@gorhom/bottom-sheet';
import { useT } from '@transifex/react';

import Item from '@screens/Profile/MyProfile/components/CountriesList/Item';
import { useUserStore } from '@store';
import { Country } from '@types';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import { getCountries } from '../../constants/home';
import { PrimaryButton } from '@components/buttons';
import { AvailableCountries } from '../../store/useUserStore';

type CountrySelectProps = {
  onConfirm: () => void;
};

const CountrySelect = (props: CountrySelectProps) => {
  const t = useT();
  const { onConfirm } = props;
  const { selectedCountry, setSelectedCountry } = useUserStore();
  const [selectedCountryLocal, setSelectedCountryLocal] = useState<AvailableCountries>(selectedCountry);
  const countries = useMemo(() => getCountries(t), [t]);

  const onPressItem = (item: AvailableCountries) => {
    setSelectedCountryLocal(item);
  };

  const onConfirmCountryModal = (selectedCountryLocal: AvailableCountries) => {
    setSelectedCountry(selectedCountryLocal);
    onConfirm();
  };

  const renderItem = useMemo(
    () =>
      ({ item }: { item: Country }) => {
        return (
          <Item
            item={item}
            selected={item.countryCode === selectedCountryLocal}
            onPress={() => onPressItem(item?.countryCode as AvailableCountries)}
            hasAreaCodes={false}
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

  const Footer = useMemo(
    () => () => {
      return (
        <>
          <Spacer spacing={16} />
          <Divider />
          <Spacer spacing={24} />
          <PrimaryButton primaryLabel={t('Save')} onPress={() => onConfirmCountryModal(selectedCountryLocal)} />
          <Spacer spacing={Platform.OS === 'android' ? 42 : 48} />
        </>
      );
    },
    [selectedCountryLocal, t],
  );

  const Header = useMemo(
    () => () => {
      return (
        <>
          <Spacer spacing={16} />
          <Text style={styles.title}>{t('Select your location')}</Text>
          <Spacer spacing={16} />
        </>
      );
    },
    [],
  );

  return (
    <FlatList
      data={countries}
      renderItem={renderItem}
      ItemSeparatorComponent={Separator}
      ListFooterComponent={Footer}
      ListHeaderComponent={Header}
      scrollEnabled={false}
    />
  );
};

const styles = StyleSheet.create({
  title: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
    lineHeight: 18,
  },
});

export default CountrySelect;
