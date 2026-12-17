import { Theme } from '@theme';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Pressable, Platform, View } from 'react-native';

type Props = {
  onToggle: (value: boolean) => void;
  isOn: boolean;
  /** Greyed out and not pressable. */
  disabled?: boolean;
};

const CustomSwitch = (props: Props) => {
  const { isOn, onToggle, disabled = false } = props;
  const animatedValue = useRef(new Animated.Value(isOn ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: isOn ? 1 : 0,
      duration: 300,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
  }, [isOn, animatedValue]);

  const moveToggle = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 24],
  });

  // Disabled: a lighter track with the knob kept solid white. Not opacity: on
  // Android that blends the knob with the track and turns it grey.
  const color = disabled
    ? Theme.colors.grey[500]
    : isOn
    ? Theme.colors.purple[500]
    : Theme.colors.darkBlue[50];

  return (
    <View style={styles.container}>
      <Pressable onPress={() => onToggle(!isOn)} disabled={disabled}>
        <View style={[styles.toggleContainer, { backgroundColor: color }]}>
          <Animated.View
            style={[
              styles.toggleWheelStyle,
              {
                marginLeft: moveToggle,
              },
            ]}
          />
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleContainer: {
    width: 51,
    height: 28,
    paddingLeft: 2,
    borderRadius: 15,
    justifyContent: 'center',
  },

  toggleWheelStyle: {
    width: 23,
    height: 23,
    backgroundColor: Theme.colors.white,
    borderRadius: 12.5,
    // iOS only: on Android, elevation on such a small white view renders it grey.
    ...Platform.select({
      ios: {
        shadowColor: Theme.colors.black,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 2.5,
      },
      default: {},
    }),
  },
});

export default CustomSwitch;
