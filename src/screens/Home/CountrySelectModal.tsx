import Header from '@screens/Profile/Header';
import Item from '@screens/Profile/MyProfile/components/CountriesList/Item';
import SelectedItem from '@screens/Profile/MyProfile/components/CountriesList/SelectedItem';
import PhoneSelectHeader from '@screens/Profile/MyProfile/components/PhoneSelectHeader';
import { useT } from '@transifex/react';
import { Country } from '@types';
import React, { forwardRef } from 'react';
import { View, Modal, StyleSheet, Dimensions, FlatList, Platform } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type CountrySelectModalProps = {
  onDismiss: () => void;
};

const CountrySelectModal = forwardRef<ActionSheetRef, CountrySelectModalProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? 50 + top + bottom : 32;

  const countries = [
    {
      name: t('Greece'),
      dialCode: '30',
      countryCode: 'GR',
      image: 'https://flagcdn.com/w320/gr.png',
    },
    {
      name: t('Belgium'),
      dialCode: '32',
      countryCode: 'BE',
      image: 'https://flagcdn.com/w320/be.png',
    },
    {
      name: t('Bulgaria'),
      dialCode: '359',
      countryCode: 'BG',
      image: 'https://flagcdn.com/w320/bg.png',
    },
    {
      name: t('Croatia'),
      dialCode: '385',
      countryCode: 'HR',
      image: 'https://flagcdn.com/w320/hr.png',
    },
    {
      name: t('Cyprus'),
      dialCode: '357',
      countryCode: 'CY',
      image: 'https://flagcdn.com/w320/cy.png',
    },
    {
      name: t('Netherlands'),
      dialCode: '31',
      countryCode: 'NL',
      image: 'https://flagcdn.com/w320/nl.png',
    },
    {
      name: 'Romania',
      dialCode: '40',
      countryCode: 'RO',
      image: 'https://flagcdn.com/w320/ro.png',
    },
  ];

  return (
    <ActionSheet
      ref={ref}
      gestureEnabled
      indicatorStyle={styles.indicator}
      onClose={onDismiss}
      containerStyle={styles.container}
    >
      <View style={[styles.container, { height: screenHeight - extraHeight }]}>
        <PhoneSelectHeader title={t('Choose country')} onClose={onDismiss} />
        <FlatList data={countries} ListHeaderComponent={<SelectedItem item={countries[0]} selected={true} />} />
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    paddingBottom: 50,
  },
  indicator: {
    backgroundColor: 'white',
  },
});

export default CountrySelectModal;
