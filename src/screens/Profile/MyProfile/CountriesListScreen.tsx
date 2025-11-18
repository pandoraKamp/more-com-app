import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';

import CountriesList from './components/CountriesList';
import Container from '@components/Container';
import BottomSheetHeader from './components/BottomSheetHeader';

import { Theme } from '@theme';
import { Country } from '@types';

type CountriesListScreenParams = {
  CountriesListScreen: {
    hasAreaCodes: boolean;
    selected?: Country;
    onSelectCountry: (country: Country) => void;
  };
};

type CountriesListScreenRouteProp = RouteProp<CountriesListScreenParams, 'CountriesListScreen'>;

const CountriesListScreen = ({ navigation }) => {
  const t = useT();
  const route = useRoute<CountriesListScreenRouteProp>();

  const { hasAreaCodes, selected, onSelectCountry } = route.params || {};
  const [tempSelection, setTempSelection] = useState<Country | undefined>(selected);

  const onClose = () => {
    navigation.goBack();
  };

  const onDone = () => {
    if (tempSelection && onSelectCountry) {
      onSelectCountry(tempSelection);
    }
    navigation.goBack();
  };

  return (
    <Container containerStyle={styles.container}>
      <BottomSheetHeader
        title={hasAreaCodes ? t('Choose your country code') : t('Choose your country')}
        hasBackButton
        onDone={onDone}
        onClose={onClose}
      />
      <View style={styles.container}>
        <CountriesList onSelectCountry={setTempSelection} selected={tempSelection} hasAreaCodes={hasAreaCodes} />
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
});

export default CountriesListScreen;
