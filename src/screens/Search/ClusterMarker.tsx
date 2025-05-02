import React, { useRef, useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, Text } from 'react-native';

import { Theme } from '@theme';

const ClusterMarker = React.memo(({ pointCount, selected }: { pointCount: number; selected: boolean }) => {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (selected) {
      scale.value = withTiming(1.5, { duration: 100 }, (finished) => {
        if (finished) {
          scale.value = withTiming(1, { duration: 100 });
        }
      });
    }
  }, [selected]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.cluster,
        {
          backgroundColor: selected ? Theme.colors.purple[900] : Theme.colors.purple[500],
        },
        animatedStyle,
      ]}
    >
      <Text style={styles.clusterText}>{pointCount}</Text>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  cluster: {
    borderRadius: 11,
    height: 22,
    width: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Theme.colors.white,
  },
  clusterText: {
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
});

export default ClusterMarker;
