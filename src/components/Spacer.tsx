import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

type Props = {
  spacing: number;
  horizontal?: boolean;
};
const Spacer = (props: Props) => {
  const { spacing, horizontal = false } = props;
  const styles = useMemo(() => createStyles(spacing), [spacing]);

  return <View style={[horizontal ? styles.horizontalSpacer : styles.verticalSpacer]}></View>;
};

export default Spacer;

const createStyles = (spacing: number) =>
  StyleSheet.create({
    horizontalSpacer: {
      paddingRight: spacing,
    },
    verticalSpacer: {
      paddingVertical: spacing / 2,
    },
  });
