import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useRoute, RouteProp } from '@react-navigation/native';

import { useUserStore } from '@store';

import CitiesList from './components/CitiesList';
import Container from '@components/Container';
import BottomSheetHeader from './components/BottomSheetHeader';

import { Theme } from '@theme';
import { City } from '@types';

type CitiesListScreenParams = {
  CitiesListScreen: {
    lang?: string;
    selectedCity?: string;
    onSelectCity: (city: City) => void;
  };
};

type CitiesListScreenRouteProp = RouteProp<CitiesListScreenParams, 'CitiesListScreen'>;

const CitiesListScreen = ({ navigation }) => {
  const t = useT();
  const route = useRoute<CitiesListScreenRouteProp>();
  const { lang, selectedCity, onSelectCity } = route.params || {};

  const { cities, setSelectedCity } = useUserStore();

  const [tempSelection, setTempSelection] = useState<City | undefined>(
    selectedCity ? { code: selectedCity, name: '' } : undefined,
  );

  // Initialize store's selectedCity from the route param code + cities list
  useEffect(() => {
    if (selectedCity && cities.length > 0) {
      const city = cities.find((c) => c.code?.toString() === selectedCity?.toString());
      if (city) setSelectedCity(city);
    } else if (!selectedCity) {
      setSelectedCity(null);
    }
  }, [cities]);

  const onClose = () => navigation.goBack();

  const onDone = () => {
    if (tempSelection?.name && onSelectCity) {
      onSelectCity(tempSelection);
    }
    navigation.goBack();
  };

  return (
    <Container containerStyle={styles.container}>
      <BottomSheetHeader
        title={t('Choose your city')}
        hasBackButton
        onDone={onDone}
        onClose={onClose}
      />
      <View style={styles.container}>
        <CitiesList
          lang={lang}
          selectedCode={tempSelection?.code}
          onSelectCity={(city) => {
            setSelectedCity(city);
            setTempSelection(city);
          }}
        />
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

export default CitiesListScreen;
