import { useCallback, useState } from 'react';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Divider from '@components/Divider';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { FlatList, View, StyleSheet, Text, useWindowDimensions, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUserStore } from '@store';
import { MoreIcons } from '@components/icons';

type Cookie = { placeholder1: string; placeholder2: string; placeholder3: string };

const Terms = () => {
  const t = useT();
  const { height } = useWindowDimensions();
  const [isSelected, setIsSelected] = useState(false);
  const { selectedLanguage, setHasAcceptedTerms } = useUserStore();

  const onButtonPress = () => {
    setHasAcceptedTerms(true);
  };

  const onToggle = useCallback(() => {
    setIsSelected((prev) => !prev);
  }, []);

  const handlePrivacyPolicyPress = () => {
    Linking.openURL(`https://www.more.com/gr-${selectedLanguage?.code}/security-and-data-protection-policy/`);
  };

  const handleTermsOfUsePress = () => {
    Linking.openURL(`https://www.more.com/gr-${selectedLanguage?.code}/terms`);
  };

  return (
    <View style={[styles.containerWrapper, { maxHeight: height }]}>
      <View style={styles.container}>
        <Text style={styles.header}>{t('Terms & Privacy')}</Text>
        <Spacer spacing={16} />
        <Text style={styles.subtitle}>{t('Before you start exploring, please confirm the following:')}</Text>
        <Spacer spacing={16} />
        <Pressable style={styles.row} onPress={onToggle}>
          <MoreIcons
            name={isSelected ? 'checkbox-true' : 'checkbox-false'}
            size={24}
            color={isSelected ? Theme.colors.purple[500] : Theme.colors.grey[600]}
          />
          <Spacer spacing={13} horizontal />
          <Text style={styles.label} numberOfLines={2}>
            {t('I accept the ')}
            <Text style={styles.link} onPress={handleTermsOfUsePress}>
              {t('Terms of Use')}
            </Text>{' '}
            {t('and have been informed about the ')}
            <Text style={styles.link} onPress={handlePrivacyPolicyPress}>
              {t('Privacy Policy')}
            </Text>
            {t('.')}
          </Text>
        </Pressable>
      </View>
      <View style={styles.buttonContainer}>
        <PrimaryButton primaryLabel={t('Done')} onPress={onButtonPress} isDisabled={!isSelected} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  containerWrapper: {
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
  },
  container: {
    backgroundColor: Theme.colors.white,
    paddingHorizontal: 16,
    paddingTop: 32,
    paddingBottom: 16,
  },
  header: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    flex: 1,
  },
  link: {
    textDecorationLine: 'underline',
  },
  buttonContainer: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
});

export default Terms;
