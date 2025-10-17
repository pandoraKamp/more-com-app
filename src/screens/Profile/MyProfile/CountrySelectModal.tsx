import React from 'react';
import { View, Modal, StyleSheet } from 'react-native';
import CountriesList from './components/CountriesList';
import BottomSheetHeader from './components/BottomSheetHeader';
import { useT } from '@transifex/react';

const CountrySelectModal = ({
  isVisible,
  hasAreaCodes,
  onClose,
  selected,
  setSelected,
}: {
  isVisible: boolean;
  hasAreaCodes: boolean;
  onClose: () => void;
}) => {
  const t = useT();

  return (
    <Modal
      visible={isVisible}
      onDismiss={onClose}
      presentationStyle="formSheet"
      transparent={false}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <BottomSheetHeader
          onClose={onClose}
          title={hasAreaCodes ? t('Choose your country code') : t('Choose your country')}
          onDone={onClose}
        />
        <View>
          <CountriesList
            onSelectCountry={(country) => setSelected(country)}
            selected={selected}
            hasAreaCodes={hasAreaCodes}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 50,
    flex: 1,
  },
});

export default CountrySelectModal;
