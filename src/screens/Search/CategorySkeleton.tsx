import { Platform, View } from 'react-native';
import GenericCard from './GenericCard';
import Spacer from '@components/Spacer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const CategorySkeleton = () => {
  const { top } = useSafeAreaInsets();
  return (
    <View
      style={{
        position: 'absolute',
        top: 80 + 102 + (Platform.OS === 'ios' ? top : 24),
        left: 16,
        right: 16,
        zIndex: 1,
        elevation: 0,
      }}
    >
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

export default CategorySkeleton;
