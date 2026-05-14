import React from 'react';
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useT } from '@transifex/react';
import { Config } from 'react-native-config';
import RenderHtml from 'react-native-render-html';

import { useReservationStore, useUserStore } from '@store';

import { MoreIcons } from '@components/icons';
import Divider from '@components/Divider';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const TermRow = ({
  isSelected,
  label,
  onPress,
}: {
  isSelected: boolean;
  label: React.ReactNode;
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
    <View style={styles.labelContainer}>{label}</View>
  </Pressable>
);

const ReservationTerms = () => {
  const t = useT();
  const { width } = useWindowDimensions();
  const languageCode = useUserStore((state) => state.selectedLanguage?.code) || 'el';
  // 16 padding each side + 24 checkbox + 8 spacer
  const htmlContentWidth = width - 32 - 24 - 8;

  const reservationData = useReservationStore((state) => state.reservationData);
  const acceptedTerms = useReservationStore((state) => state.acceptedTerms);
  const acceptedToS = useReservationStore((state) => state.acceptedToS);
  const acceptedReceiveUpdates = useReservationStore((state) => state.acceptedReceiveUpdates);
  const toggleTerm = useReservationStore((state) => state.toggleTerm);
  const toggleToS = useReservationStore((state) => state.toggleToS);
  const toggleReceiveUpdates = useReservationStore((state) => state.toggleReceiveUpdates);

  const terms = reservationData?.merchantTerms ?? [];
  const producerName = reservationData?.producer.name ?? '';

  const handleTermsOfUsePress = () => {
    Linking.openURL(`${Config.BASE_URL_HOME}/gr-${languageCode}/terms`);
  };

  const tosLabel = (
    <Text style={styles.label}>
      {t("I accept More.com's ")}
      <Text style={styles.link} onPress={handleTermsOfUsePress}>
        {t('Terms of Use.')}
      </Text>
      <Text style={styles.mandatory}> *</Text>
    </Text>
  );

  const receiveUpdatesLabel = (
    <Text style={styles.label}>
      {t('I wish to receive updates from')} {producerName}.
    </Text>
  );

  return (
    <View style={styles.container}>
      <Divider color={Theme.colors.grey[600]} />
      <Spacer spacing={20} />
      {terms.map((term) => {
        const html = term.isMandatory ? `${term.text}<span class="mandatory"> *</span>` : term.text;
        const termLabel = (
          <RenderHtml
            contentWidth={htmlContentWidth}
            source={{ html }}
            tagsStyles={{
              body: { margin: 0, padding: 0 },
              span: { fontFamily: Theme.fonts.fontFamily.normal },
              p: { margin: 0, padding: 0 },
              a: { color: Theme.colors.purple[500] },
            }}
            classesStyles={{ mandatory: { color: Theme.colors.red[500] } }}
            baseStyle={{
              fontSize: Theme.fonts.fontSize.body2,
              fontFamily: Theme.fonts.fontFamily.normal,
              color: Theme.colors.darkBlue[900],
              lineHeight: 20,
            }}
          />
        );
        return (
          <React.Fragment key={term.id}>
            <TermRow
              isSelected={!!acceptedTerms[term.id]}
              label={termLabel}
              onPress={() => toggleTerm(term.id)}
            />
            <Spacer spacing={6} />
          </React.Fragment>
        );
      })}
      <TermRow isSelected={acceptedReceiveUpdates} label={receiveUpdatesLabel} onPress={toggleReceiveUpdates} />
      <Spacer spacing={6} />
      <TermRow isSelected={acceptedToS} label={tosLabel} onPress={toggleToS} />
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
  labelContainer: {
    flex: 1,
  },
  label: {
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
