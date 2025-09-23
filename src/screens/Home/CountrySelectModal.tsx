import React, { forwardRef } from 'react';
import {  StyleSheet } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';


import { Theme } from '@theme';
import CountrySelect from './CountrySelect';

type CountrySelectModalProps = {
  isOpen: boolean;
  onDismiss: () => void;
};

const CountrySelectModal = forwardRef<ActionSheetRef, CountrySelectModalProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;

  return (
    <ActionSheet
      ref={ref}
      gestureEnabled
      indicatorStyle={styles.indicator}
      onClose={onDismiss}
      containerStyle={styles.container}
    >
      <CountrySelect onDismiss={onDismiss}/>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    backgroundColor: Theme.colors.white,
  },
  indicator: {
    backgroundColor: 'white',
  },
});

export default CountrySelectModal;
