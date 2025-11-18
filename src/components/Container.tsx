import React, { ReactElement } from 'react';
import { View, StyleSheet, Platform, ViewStyle } from 'react-native';

import { Theme } from '@theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ContainerProps = {
  hasPaddingBottom?: boolean;
  hasHorizontalPadding?: boolean;
  containerStyle?: ViewStyle;
  children: ReactElement<any, any>;
};

const Container = (props: ContainerProps) => {
  const { hasPaddingBottom, hasHorizontalPadding = true, children, containerStyle } = props;
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        containerStyle,
        { paddingTop: insets.top },
        hasPaddingBottom ? { paddingBottom: Platform.OS === 'android' ? 32 : 48 } : {},
      ]}
    >
      <View style={{ flex: 1, paddingHorizontal: hasHorizontalPadding ? 16 : 0 }}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
  },
});

export default Container;
