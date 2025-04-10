import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { Theme } from '@theme';

type Props = {
  title: string;
  isLoading: boolean;
};

const FilterChip = (props: Props) => {
  const { title, isLoading } = props;

  return isLoading ? (
    <SkeletonContent
      containerStyle={{ paddingLeft: 8, paddingBottom: 24 }}
      boneColor={Theme.colors.grey[600]}
      isLoading={true}
      useNativeDriver={false}
      layout={[{ key: 'chip', width: 77, height: 24, borderRadius: 4 }]}
    />
  ) : (
    <TouchableOpacity style={styles.container}>
      <Text style={styles.title}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    height: 32,
    justifyContent: 'center',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
});

export default FilterChip;
