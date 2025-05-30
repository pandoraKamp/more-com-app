import React, { ReactElement } from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';

import { Theme } from '@theme';

type ContainerProps = {
  children: ReactElement<any, any>;
};

const Container = (props: ContainerProps) => {
  const { children } = props;
  return (
    <SafeAreaView style={styles.container}>
      <View style={{ flex: 1, paddingHorizontal: 16 }}>{children}</View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
  },
});

export default Container;
