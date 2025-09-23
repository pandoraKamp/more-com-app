import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import FilterChips from './FilterChips';

import { Theme } from '@theme';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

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
      <View style={styles.header}>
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
            <View style={styles.row}>
              <Text style={styles.subtitle}>{t('Events in ')}</Text>
              <TouchableOpacity onPress={onCountryPress}>
                <Text style={[styles.subtitle, { textDecorationLine: 'underline' }]}>{t(selectedCountry?.name)}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
      {selectedCountry?.countryCode === 'GR' ? (
        <>
          <Spacer spacing={24} />
          <FilterChips isLoading={isLoading} />
        </>
      ) : (
        <Spacer spacing={24} />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
  },
  title: {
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
