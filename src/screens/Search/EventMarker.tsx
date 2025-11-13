import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Theme } from '@theme';

const EventMarker = React.memo(({ selected, imageUrl }: { selected: boolean; imageUrl: string }) => {
  const size = selected ? 56 : 40;
  const borderRadius = size / 2;

  return (
    <View
      style={[
        styles.marker,
        {
          height: size,
          width: size,
          borderRadius: borderRadius,
          borderColor: selected ? Theme.colors.purple[500] : Theme.colors.white,
          overflow: 'hidden',
        },
      ]}
    >
      <Image source={{ uri: imageUrl }} style={{ height: size, width: size }} />
    </View>
  );
});

const styles = StyleSheet.create({
  marker: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
});

export default EventMarker;
