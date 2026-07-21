import { ActivityIndicator, Image, Platform, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useUserStore, useEventStore } from '@store';
import { toDisplay } from '../../helpers/getDisplayName';

import Spacer from '@components/Spacer';
import CategoryChips from './CategoryChips';

import { Theme } from '@theme';
import ProfileHeader from '@screens/Profile/ProfileHeader';

type HomeHeaderProps = {
  isLoading: boolean;
};

const homepage_gradient = require('../../../assets/images/Gradients_homepage.png');

const HomeHeader = (props: HomeHeaderProps) => {
  const { isLoading } = props;
  const t = useT();
  const { user } = useUserStore();
  const { isRefetching } = useEventStore();
  const { top } = useSafeAreaInsets();

  const welcomeMessage = useMemo(() => {
    const messages = [
      "Let's go somewhere fun, {name}",
      'Where to, {name}?',
      'Time for new experiences, {name}',
      "Let's live it up, {name}",
      'Off to events, {name}',
    ];

    const randomIndex = Math.floor(Math.random() * messages.length);
    const messageKey = messages[randomIndex];

    if (user?.firstName) {
      let displayName = toDisplay(user.firstName);
      return t(messageKey, { name: displayName });
    } else {
      // For messages without a name, use alternative versions
      const messagesWithoutName = [
        "Let's go somewhere fun",
        'Where to?',
        'Time for new experiences',
        "Let's live it up",
        'Off to events',
      ];
      return t(messagesWithoutName[randomIndex]);
    }
  }, [user?.firstName, t]);
  return (
    <>
      <Spacer spacing={top} />
      <Image source={homepage_gradient} style={styles.image} resizeMode="contain" />
      <Spacer spacing={20} />
      {Platform.OS === 'ios' && isRefetching && (
        <View style={[styles.refreshIndicator, { top: top }]}>
          <ActivityIndicator size="small" color={Theme.colors.purple[500]} />
        </View>
      )}
      <>
        {isLoading ? (
          <SkeletonContent
            containerStyle={{ alignContent: 'flex-start', paddingLeft: 16 }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[
              { key: 'welcome', width: 261, height: 24, borderRadius: 4 },
              { key: 'spacer', width: 0, height: 24 },
            ]}
          />
        ) : (
          <>
            <View style={styles.headerRow}>
              <Text style={styles.title} numberOfLines={2}>{welcomeMessage}</Text>
              <View style={styles.bellContainer}>
                <ProfileHeader />
              </View>
            </View>
            <Spacer spacing={16} />
          </>
        )}
        <CategoryChips isLoading={isLoading} />
      </>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
  },
  refreshIndicator: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  headerRow: {
    paddingRight: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    paddingLeft: 16,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.black,
    lineHeight: 24
  },
  bellContainer: {
    flexShrink: 0,
    marginLeft: 8,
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
  image: {
    width: 1215,
    height: 1079,
    top: Platform.OS === 'android' ? -750 : -650,
    left: -550,
    position: 'absolute',
    zIndex: -100,
  },
});

export default HomeHeader;
