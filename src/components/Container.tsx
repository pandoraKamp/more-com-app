import React, { ReactElement } from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';

import { Theme } from '@theme';

type ContainerProps = {
  children: ReactElement<any, any>;
};

const Container = (props: ContainerProps) => {
  const { children } = props;
  return <SafeAreaView style={styles.container}>{children}</SafeAreaView>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.grey[300],
  },
});

export default Container;
