import React, { ReactElement } from 'react';
import { View, StyleSheet } from 'react-native';

import { Theme } from '@theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type ContainerProps = {
  hasPaddingBottom?: boolean;
  children: ReactElement<any, any>;
};

const Container = (props: ContainerProps) => {
  const { hasPaddingBottom, children } = props;
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.container, { paddingTop: insets.top }, hasPaddingBottom ? { paddingBottom: insets.bottom } : {}]}
    >
      <View style={{ flex: 1, paddingHorizontal: 16 }}>{children}</View>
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
