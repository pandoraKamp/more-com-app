import React, { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { useT } from '@transifex/react';
import { CommonActions } from '@react-navigation/native';

import { useEventStore, useUserStore } from '@store';

import Header from '../Header';
import Divider from '@components/Divider';
import Container from '@components/Container';
import Item from '../MyProfile/components/CountriesList/Item';
import Spacer from '@components/Spacer';

import { Country } from '@types';
import { getCountries } from '../../../constants/home';
import { PROFILE_ROUTES } from '../../../constants/routes';

const SelectCountry = ({ navigation }) => {
  const t = useT();
  const { selectedCountry, setSelectedCountry } = useUserStore();
  const { resetStore } = useEventStore();
  const countries = useMemo(() => getCountries(t), [t]);

  const onPressItem = (item: string) => {
    setSelectedCountry(item);
    resetStore();

    // Reset ProfileStack to initial state before navigating away
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: PROFILE_ROUTES.PROFILE }],
      })
    );

    // Navigate to HomeStack
    navigation.getParent()?.navigate('HomeStack', { screen: 'Home' });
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


  return (
    <Container>
      <Header title={t('Choose country')} canGoBack={true} />
      <FlatList
        data={countries}
        renderItem={renderItem}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={Separator}
      />
    </Container>
  );
};

export default SelectCountry;
