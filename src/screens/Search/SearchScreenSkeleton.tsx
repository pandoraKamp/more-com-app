import Spacer from '@components/Spacer';
import { View } from 'react-native';
import GenericCard from './GenericCard';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { Theme } from '@theme';

const SearchScreenSkeleton = () => {
  return (
    <View style={{ paddingHorizontal: 16 }}>
      <SkeletonContent
        containerStyle={{ alignSelf: 'flex-start' }}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'title', width: 93, height: 24, borderRadius: 4 }]}
      />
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
      <Spacer spacing={8} />
      <GenericCard isLoading={true} />
      <Spacer spacing={8} />
      <GenericCard isLoading={true} />
    </View>
  );
};


export default SearchScreenSkeleton;
