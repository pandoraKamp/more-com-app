import Spacer from '@components/Spacer';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import GenericCard from './GenericCard';

import { Theme } from '@theme';

const ExploreSkeleton = () => {
  const { top, bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  return (
    <View style={[styles.container, { paddingTop: top, paddingBottom: bottom }]}>
      <Spacer spacing={24} />
      <SkeletonContent
        isLoading={true}
        containerStyle={{ alignItems: 'flex-start' }}
        useAnimatedDriver={true}
        boneColor={Theme.colors.grey[600]}
        layout={[
          { key: 'searchbar', width: width - 32, height: 32, borderRadius: 4 },
          { key: 'spacer1', width: 0, height: 24 },
          { key: 'header', width: 134, height: 20, borderRadius: 4 },
        ]}
      />
      <Spacer spacing={24} />
      <GenericCard isLoading={true} />
      <Spacer spacing={8} />
      <GenericCard isLoading={true} />
      <Spacer spacing={8} />
      <GenericCard isLoading={true} />
      <Spacer spacing={8} />
      <GenericCard isLoading={true} />
      <Spacer spacing={8} />
      <GenericCard isLoading={true} />
      <Spacer spacing={8} />
      <GenericCard isLoading={true} />
      <Spacer spacing={8} />
      <GenericCard isLoading={true} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300], paddingHorizontal: 16 },
});

export default ExploreSkeleton;
