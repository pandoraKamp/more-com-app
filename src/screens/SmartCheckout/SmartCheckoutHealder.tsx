import { Animated, StyleSheet, View } from 'react-native';

import IconButton from '@components/buttons/IconButton';

import { Theme } from '@theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SmartCheckoutHealder = (navigation) => {
  const insets = useSafeAreaInsets();
  const { onBackPress, buttonTranslateY } = navigation;

  return (
    <>
      <Animated.View
        style={[
          styles.backButton,
          {
            top: insets.top + 16,
            transform: [{ translateY: buttonTranslateY }],
          },
        ]}
      >
        <IconButton name="chevron-left" size={24} color={Theme.colors.darkBlue[900]} onPress={onBackPress} />
      </Animated.View>
      <View
        style={[
          styles.safeAreaCover,
          {
            height: insets.top,
            backgroundColor: 'transparent',
          },
        ]}
      />
    </>
  );
};

const styles = StyleSheet.create({
  backButton: {
    left: 16,
    position: 'absolute',
    zIndex: 1,
    height: 32,
    width: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  safeAreaCover: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
  },
});

export default SmartCheckoutHealder;
