import { memo, useCallback } from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { useEventStore } from '@store';
import { IconButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';

type SearchHeaderProps = {
  redirectUrl?: string;
  onPress: () => void;
  /** 0 = fully visible, 1 = fully collapsed */
  collapseProgressSV?: Animated.SharedValue<number>;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SearchHeader = ({ redirectUrl, onPress, collapseProgressSV }: SearchHeaderProps) => {
  const navigation = useNavigation();
  const t = useT();
  const { resetFilters } = useEventStore();
  const { reset } = useFormContext();

  const resetScreen = useCallback(() => {
    reset();
    resetFilters();
  }, [reset, resetFilters]);

  const handleBack = () => {
    if (redirectUrl) {
      navigation.navigate(redirectUrl as never);
      resetScreen();
    } else {
      // Check if we can go back in the current stack
      if (navigation.canGoBack()) {
        navigation.goBack();
      }
    }
  };

  // Animate ONLY the search pressable upwards, keep row height fixed.
  const pressableStyle = useAnimatedStyle(() => {
    const p = collapseProgressSV?.value ?? 0;
    return {
      opacity: interpolate(p, [0, 1], [1, 0]),
      transform: [
        // move up enough to fully hide inside the clipped wrapper
        { translateY: interpolate(p, [0, 1], [0, -40]) },
        { scale: interpolate(p, [0, 1], [1, 0.98]) },
      ],
    };
  }, [collapseProgressSV]);

  // Use useAnimatedStyle to read the shared value properly
  const disableTouchesStyle = useAnimatedStyle(() => {
    const p = collapseProgressSV?.value ?? 0;
    return { pointerEvents: p > 0.98 ? 'none' : 'auto' };
  }, [collapseProgressSV]);

  return (
    <>
      <Spacer spacing={24} />
      <View style={styles.header}>
        <IconButton
          size={24}
          name="chevron-left"
          color={Theme.colors.darkBlue[900]}
          onPress={handleBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        />
        <Spacer spacing={12} horizontal />
        {/* Fixed-height, clipped wrapper so the back button never shifts */}
        <View style={styles.inputWrap}>
          <AnimatedPressable
            style={[styles.inputContainer, pressableStyle, disableTouchesStyle]}
            onPress={onPress}
          >
            <MoreIcons name="search" size={24} color={Theme.colors.darkBlue[900]} />
            <Spacer spacing={4} horizontal />
            <Text style={styles.input}>{t('Search anything ')}</Text>
          </AnimatedPressable>
        </View>
      </View>
      <Spacer spacing={24} />
    </>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  inputWrap: {
    flex: 1,
    height: 32,
    overflow: 'hidden',
    justifyContent: 'center',
  },

  inputContainer: {
    flex: 1, 
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
    height: 32,
  },
  input: {
    flex: 1,
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingVertical: 0,
  },
});

export default memo(
  SearchHeader,
  (prev, next) =>
    prev.onPress === next.onPress &&
    prev.redirectUrl === next.redirectUrl &&
    prev.collapseProgressSV === next.collapseProgressSV,
);
