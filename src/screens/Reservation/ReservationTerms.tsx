import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { Config } from 'react-native-config';

import { useUserStore } from '@store';

import { MoreIcons } from '@components/icons';
import Divider from '@components/Divider';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import type { MerchantTerm } from '../../types/reservation';

interface ReservationTermsProps {
  terms: MerchantTerm[];
  acceptedTerms: Record<number, boolean>;
  acceptedToS: boolean;
  onToggleTerm: (id: number) => void;
  onToggleToS: () => void;
}

const TermRow = ({
  isSelected,
  label,
  isMandatory,
  onPress,
}: {
  isSelected: boolean;
  label: React.ReactNode;
  isMandatory: boolean;
  onPress: () => void;
}) => (
  <Pressable
    style={styles.row}
    onPress={onPress}
    accessibilityRole="checkbox"
    accessibilityState={{ checked: isSelected }}
  >
    <MoreIcons
      name={isSelected ? 'checkbox-true' : 'checkbox-false'}
      size={24}
      color={isSelected ? Theme.colors.purple[500] : Theme.colors.grey[600]}
    />
    <Spacer spacing={8} horizontal />
    <Text style={styles.label}>
      {label}
      {isMandatory && <Text style={styles.mandatory}> *</Text>}
    </Text>
  </Pressable>
);

const ReservationTerms = ({ terms, acceptedTerms, acceptedToS, onToggleTerm, onToggleToS }: ReservationTermsProps) => {
  const t = useT();
  const languageCode = useUserStore((state) => state.selectedLanguage?.code) || 'el';

  const handleTermsOfUsePress = () => {
    Linking.openURL(`${Config.BASE_URL_HOME}/gr-${languageCode}/terms`);
  };

  const tosLabel = (
    <>
      {t("I accept More.com's ")}
      <Text style={styles.link} onPress={handleTermsOfUsePress}>
        {t('Terms of Use.')}
      </Text>
    </>
  );

  return (
    <View style={styles.container}>
      <Divider color={Theme.colors.grey[600]} />
      <Spacer spacing={20} />
      {terms.map((term) => (
        <React.Fragment key={term.id}>
          <TermRow
            isSelected={!!acceptedTerms[term.id]}
            label={term.text}
            isMandatory={term.isMandatory}
            onPress={() => onToggleTerm(term.id)}
          />
          <Spacer spacing={6} />
        </React.Fragment>
      ))}
      <TermRow isSelected={acceptedToS} label={tosLabel} isMandatory={true} onPress={onToggleToS} />
      <Spacer spacing={20} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    flex: 1,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    lineHeight: 20,
  },
  mandatory: {
    color: Theme.colors.red[500],
  },
  link: {
    color: Theme.colors.purple[500],
  },
});

export default ReservationTerms;
