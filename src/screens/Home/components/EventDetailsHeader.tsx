import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

interface EventDetailsHeaderProps {
  currentUrl: string;
  backgroundColor: string;
  buttonTranslateY: Animated.Value;
  onBackPress: () => void;
  isFromCheckout: boolean;
}

const EventDetailsHeader: React.FC<EventDetailsHeaderProps> = ({
  currentUrl,
  backgroundColor,
  buttonTranslateY,
  onBackPress,
  isFromCheckout,
}) => {
  const insets = useSafeAreaInsets();

  // Determine which icon to show
  const iconName = isFromCheckout && currentUrl.includes('order-details') ? 'home_button' : 'chevron-left';

  if (currentUrl.includes('order-details') || currentUrl.includes('reservation')) {
    return (
      <View
        style={[
          styles.header,
          {
            backgroundColor,
          },
        ]}
      >
        <IconButton
          name={iconName}
          size={24}
          color={Theme.colors.darkBlue[900]}
          onPress={onBackPress}
        />
      </View>
    );
  } else {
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
              backgroundColor,
            },
          ]}
        />
      </>
    );
  }

};

const styles = StyleSheet.create({
  header: { paddingTop: 28, paddingBottom: 8, paddingHorizontal: 16 },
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

export default EventDetailsHeader;
