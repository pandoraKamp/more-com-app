import React, { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { useT } from '@transifex/react';

import { useEventStore, useUserStore } from '@store';

import Header from '../Header';
import Divider from '@components/Divider';
import Container from '@components/Container';
import Item from '../MyProfile/components/CountriesList/Item';
import Spacer from '@components/Spacer';
import SelectedItem from '../MyProfile/components/CountriesList/SelectedItem';

import { Country } from '@types';
import { countries } from '../../../constants/home';

const SelectCountry = ({ navigation }) => {
  const t = useT();
  const { selectedCountry, setSelectedCountry } = useUserStore();
  const { resetStore } = useEventStore();

  const selected = useMemo(() => {
    return countries.find((country) => country.countryCode === selectedCountry);
  }, [countries]);

  const countryList = useMemo(() => {
    return countries.filter((country) => country.countryCode !== selectedCountry);
  }, [countries]);

  const onPressItem = (item: string) => {
    setSelectedCountry(item);
    resetStore();
    navigation.navigate('HomeStack', { screen: 'Home' });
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

  const ListHeader = useMemo(
    () => () => {
      if (!selected) return null;
      return (
        <View style={{ marginTop: -16 }}>
          <SelectedItem item={selected} selected={selected.countryCode === selectedCountry} title={t('Selected')} />
          <Spacer spacing={16} />
        </View>
      );
    },
    [selectedCountry],
  );

  return (
    <Container>
      <Header title={t('Choose country')} canGoBack={true} />
      <FlatList
        data={countryList}
        ListHeaderComponent={ListHeader}
        renderItem={renderItem}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={Separator}
      />
    </Container>
  );
};

export default SelectCountry;
