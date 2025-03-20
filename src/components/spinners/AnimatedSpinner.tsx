import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Rect, G, Path } from 'react-native-svg';

const AnimatedSpinner = () => {
  const rotateValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotateValue, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ).start();
  }, [rotateValue]);

  const rotate = rotateValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Animated.View
        style={{
          transform: [{ rotate }],
        }}
      >
        <Svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24" width="24">
          <Rect x="0" y="0" width="24" height="24" rx="5" ry="5" stroke="none" fill="#7553fd00" />
          <G fill="#212121" transform="translate(4.8 4.8) scale(0.6)">
            <G>
              <Path d="M18 11h6v2h-6z" fill="#212121" />
              <Path d="M17.364 15.364h2v6h-2z" fill="#212121" opacity=".4" transform="rotate(-45 18.364 18.364)" />
              <Path d="M11 18h2v6h-2z" fill="#212121" opacity=".4" />
              <Path d="M2.636 17.364h6v2h-6z" fill="#212121" opacity=".4" transform="rotate(-45 5.636 18.365)" />
              <Path d="M0 11h6v2H0z" fill="#212121" opacity=".4" />
              <Path d="M4.636 2.636h2v6h-2z" fill="#212121" opacity=".4" transform="rotate(-45 5.636 5.637)" />
              <Path d="M11 0h2v6h-2z" fill="#212121" opacity=".6" />
              <Path d="M15.364 4.636h6v2h-6z" fill="#212121" opacity=".8" transform="rotate(-45 18.364 5.637)" />
            </G>
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
};

export default AnimatedSpinner;