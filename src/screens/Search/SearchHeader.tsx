import { memo, useCallback } from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useEventStore, useUserStore } from '@store';
import { IconButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';

type SearchHeaderProps = {
  redirectUrl?: string | boolean;
  opacity?: any;
  hasBackButton?: boolean;
  onPress: () => void;
};

const SearchHeader = ({ redirectUrl, hasBackButton = true, onPress, opacity }: SearchHeaderProps) => {
  const navigation = useNavigation();
  const t = useT();
  const { resetFilters } = useEventStore();
  const { reset } = useFormContext();
  const { fontScale } = useUserStore();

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

  return (
    <View style={{ backgroundColor: Theme.colors.grey[300] }}>
      <Spacer spacing={24} />
      <View style={styles.header}>
        {hasBackButton ? (
          <>
            <IconButton
              size={24}
              name="chevron-left"
              color={Theme.colors.darkBlue[900]}
              onPress={handleBack}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            />
            <Spacer spacing={12} horizontal />
          </>
        ) : null}
        <Animated.View style={[styles.inputWrap, opacity]}>
          <TouchableOpacity style={styles.inputContainer} onPress={onPress}>
            <MoreIcons name="search" size={24 * fontScale} color={Theme.colors.darkBlue[900]} />
            <Spacer spacing={4} horizontal />
            <Text style={styles.input}>{t('Search anything ')}</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
      <Spacer spacing={24} />
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  inputWrap: {
    flex: 1,
    overflow: 'visible',
    justifyContent: 'center',
  },
  inputContainer: {
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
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
    prev.onPress === next.onPress && prev.redirectUrl === next.redirectUrl && prev.opacity === next.opacity,
);
