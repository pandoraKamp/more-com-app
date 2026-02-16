import React, { forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import { Theme } from '@theme';
import CountrySelect from './CountrySelect';

type CountrySelectModalProps = {
  onDismiss: () => void;
};

const CountrySelectModal = forwardRef<ActionSheetRef, CountrySelectModalProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;

  return (
    <View style={{ width: '100%' }}>
      <ActionSheet
        ref={ref}
        gestureEnabled
        indicatorStyle={styles.indicator}
        onClose={onDismiss}
        containerStyle={styles.container}
        useBottomSafeAreaPadding={false}
      >
        <CountrySelect onDismiss={onDismiss} />
      </ActionSheet>
    </View>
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
