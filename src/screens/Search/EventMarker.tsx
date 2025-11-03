import React from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { Theme } from '@theme';

const EventMarker = React.memo(
  ({ selected }: { selected: boolean }) => {
    const size = selected ? 24 : 16;
    const borderRadius = size / 2;

    return (
      <Animated.View
        style={[
          styles.marker,
          {
            height: size,
            width: size,
            borderRadius: borderRadius,
            backgroundColor: selected ? Theme.colors.purple[900] : Theme.colors.purple[500],
            borderColor: selected ? Theme.colors.purple[900] : Theme.colors.purple[500],
          },
        ]}
      />
    );
  },
  (prev, next) => prev.selected === next.selected,
);

const styles = StyleSheet.create({
  marker: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
});

export default EventMarker;
