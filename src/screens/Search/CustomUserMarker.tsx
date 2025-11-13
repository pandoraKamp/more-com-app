import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Theme } from '@theme';

const CustomUserMarker = () => {
  const size = 18;
  const borderRadius = size / 2;

  return (
    <View
      style={[
        styles.marker,
        {
          height: size,
          width: size,
          borderRadius: borderRadius,
          backgroundColor: Theme.colors.purple[500],
          borderColor: Theme.colors.white,
        },
      ]}
    />
  );
};

const styles = StyleSheet.create({
  marker: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
});

export default CustomUserMarker;
