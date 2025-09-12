import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useNavigation } from '@react-navigation/native';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { artSections } from '../../constants/home';
import { useEventStore } from '@store';

type HomeSectionHeaderProps = { id: string; title: string; isLoading: boolean; categoryId?: number };

const HomeSectionHeader = (props: HomeSectionHeaderProps) => {
  const { id, title, isLoading, categoryId } = props;
  const navigation = useNavigation();
  const t = useT();
  const { setSelectedCategory } = useEventStore();

  const handleNavigation = () => {
    setSelectedCategory(categoryId);
    navigation.navigate('SearchStack', { screen: 'ExploreScreen', params: { redirectUrl: 'HomeStack' } });
  };

  return isLoading ? (
    <View style={{ paddingHorizontal: 16 }}>
      <Spacer spacing={24} />
      <SkeletonContent
        containerStyle={{ alignContent: 'flex-start' }}
        boneColor={Theme.colors.grey[600]}
        isLoading={true}
        useNativeDriver={false}
        layout={[{ key: 'header', width: 261, height: 20, borderRadius: 4 }]}
      />
      <Spacer spacing={8} />
    </View>
  ) : (
    <>
      <Spacer spacing={24} />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t(title)}</Text>
        {artSections.includes(id) ? (
          <TouchableOpacity style={styles.row} onPress={handleNavigation}>
            <Text style={styles.seeAllButton}>{t('See all')}</Text>
            <Spacer spacing={8} horizontal />
            <MoreIcons name="chevron-right" size={20} color={Theme.colors.purple[500]} />
          </TouchableOpacity>
        ) : null}
      </View>
      <Spacer spacing={8} />
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    paddingHorizontal: 16,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    lineHeight: 24,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingRight: 10 },
  seeAllButton: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
});

export default HomeSectionHeader;
