import React from 'react';
import { View, Modal, StyleSheet } from 'react-native';
import CountriesList from './components/CountriesList';
import PhoneSelectHeader from './components/PhoneSelectHeader';

export default function PhoneSelectModal({
  isVisible,
  hasAreaCodes,
  onClose,
  selectedPrefix,
  setSelectedPrefix,
}: {
  isVisible: boolean;
  hasAreaCodes: boolean;
  onClose: () => void;
}) {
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
        <PhoneSelectHeader onClose={onClose} />
        <View>
          <CountriesList
            onSelectCountry={(country) => setSelectedPrefix(country)}
            selected={selectedPrefix}
            hasAreaCodes={hasAreaCodes}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 50,
    flex: 1,
  },
});
