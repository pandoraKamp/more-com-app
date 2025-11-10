import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useUserStore } from '@store';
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
            <View
              style={{ paddingRight: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <Text style={styles.title}>{welcomeMessage}</Text>
              <ProfileHeader />
            </View>
            <Spacer spacing={24} />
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
  title: {
    paddingLeft: 16,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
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
  image: {
    width: 1215,
    height: 1079,
    top: Platform.OS === 'android' ? -750 : -700,
    left: -550,
    position: 'absolute',
  },
});

export default HomeHeader;
