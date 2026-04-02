import { Theme } from '@theme';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Pressable, View } from 'react-native';

type Props = {
  onToggle: (value: boolean) => void;
  isOn: boolean;
  isDisabled?: boolean;
};

const CustomSwitch = (props: Props) => {
  const { isOn, onToggle, isDisabled } = props;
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

  const color = isOn ? Theme.colors.purple[500] : Theme.colors.darkBlue[50];
  const trackColor = isDisabled ? `${color}66` : color;

  return (
    <View style={styles.container}>
      <Pressable onPress={onToggle} disabled={isDisabled}>
        <View style={[styles.toggleContainer, { backgroundColor: trackColor }]}>
          <Animated.View
            style={[
              styles.toggleWheelStyle,
              {
                marginLeft: moveToggle,
                elevation: isDisabled ? 0 : 1.5,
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
    shadowColor: Theme.colors.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 2.5,
  },
});

export default CustomSwitch;
