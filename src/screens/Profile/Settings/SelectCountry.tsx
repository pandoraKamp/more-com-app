import React, { useMemo } from 'react';
import { FlatList } from 'react-native';
import { useT } from '@transifex/react';

import { useEventStore, useUserStore } from '@store';

import Header from '../Header';
import Divider from '@components/Divider';
import Container from '@components/Container';
import Item from '../MyProfile/components/CountriesList/Item';
import Spacer from '@components/Spacer';

import { Country } from '@types';
import { getCountries } from '../../../constants/home';
import { TAB_ROUTES, HOME_ROUTES } from '../../../constants/routes';

const SelectCountry = ({ navigation }) => {
  const t = useT();
  const { selectedCountry, setSelectedCountry } = useUserStore();
  const { resetStore } = useEventStore();
  const countries = useMemo(() => getCountries(t), [t]);

  const onPressItem = (item: string) => {
    setSelectedCountry(item);
    resetStore();

    // Pop to the top of ProfileStack to go back to Profile screen
    navigation.popToTop();

    // Navigate to HomeStack
    navigation.getParent()?.getParent()?.navigate(TAB_ROUTES.HOME_STACK, { screen: HOME_ROUTES.HOME });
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
