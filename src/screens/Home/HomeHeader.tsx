import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import FilterChips from '../Search/FilterChips';

import { Theme } from '@theme';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import CategoryChips from './CategoryChips';

type HomeHeaderProps = {
  selectedCountry: { name: string; dialCode: string; countryCode: string; image: string } | undefined;
  onCountryPress: () => void;
  isLoading: boolean;
};

const HomeHeader = (props: HomeHeaderProps) => {
  const { selectedCountry, onCountryPress, isLoading } = props;
  const t = useT();

  return (
    <>
      <Spacer spacing={23} />
      <>
        {isLoading ? (
          <SkeletonContent
            containerStyle={{ alignContent: 'flex-start' }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[
              { key: 'welcome', width: 261, height: 24, borderRadius: 4 },
              { key: 'spacer', width: 0, height: 4 },
              { key: 'country', width: 261, height: 16, borderRadius: 4 },
            ]}
          />
        ) : (
          <>
            <Text style={styles.title}>{t('Welcome to more.com')}</Text>
            <Spacer spacing={24} />
            <CategoryChips isLoading={isLoading} />
          </>
        )}
      </>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
  },
  title: {
    paddingLeft: 16,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.h6,
    color: Theme.colors.black,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.black,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default HomeHeader;
