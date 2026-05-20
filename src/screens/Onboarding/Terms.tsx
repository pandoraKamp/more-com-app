import { useCallback, useState } from 'react';
import { useT } from '@transifex/react';
import { View, StyleSheet, Text, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Config from 'react-native-config';
import { useUserStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

const Terms = () => {
  const t = useT();
  const { bottom } = useSafeAreaInsets();
  const [isSelected, setIsSelected] = useState(false);
  const { selectedLanguage, setHasAcceptedTerms } = useUserStore();

  const onButtonPress = () => {
    setHasAcceptedTerms(true);
  };

  const onToggle = useCallback(() => {
    setIsSelected((prev) => !prev);
  }, []);

  const handlePrivacyPolicyPress = () => {
    Linking.openURL(`${Config.BASE_URL_HOME}/gr-${selectedLanguage?.code}/security-and-data-protection-policy/`);
  };

  const handleTermsOfUsePress = () => {
    Linking.openURL(`${Config.BASE_URL_HOME}/gr-${selectedLanguage?.code}/terms`);
  };

  return (
    <View style={styles.containerWrapper}>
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
            {'.'}
          </Text>
        </Pressable>
      </View>
      <View style={[styles.buttonContainer, { paddingBottom: bottom || 24 }]}>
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
