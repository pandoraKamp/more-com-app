import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

/** Step 1 (handoff §4.1): Share is the working method; Transfer shows, muted, with "Coming soon". */
const MethodStep = ({ onPickShare }: { onPickShare: () => void }) => {
  const t = useT();
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={onPickShare}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        <View style={styles.textColumn}>
          <Text style={styles.title}>{t('Share')}</Text>
          <Spacer spacing={8} />
          <Text style={styles.description}>
            {t('Send the ticket by email or link. It can be used as normal, but you keep managing it.')}
          </Text>
        </View>
        <Spacer spacing={16} horizontal />
        <MoreIcons name={'chevron-bold'} size={24} color={Theme.colors.darkBlue[900]} />
      </Pressable>
      <Spacer spacing={16} />
      <View style={styles.card} accessibilityState={{ disabled: true }}>
        <View style={styles.textColumn}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, styles.muted]}>{t('Transfer')}</Text>
            <Spacer spacing={8} horizontal />
            <View style={styles.soonPill}>
              <Text style={styles.soonText}>{t('Coming soon')}</Text>
            </View>
          </View>
          <Spacer spacing={8} />
          <Text style={[styles.description, styles.muted]}>
            {t('Transfer the ticket to someone else. Once they accept, it’s theirs to use and manage.')}
          </Text>
        </View>
        <Spacer spacing={16} horizontal />
        <View style={styles.muted}>
          <MoreIcons name={'chevron-bold'} size={24} color={Theme.colors.darkBlue[900]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
    backgroundColor: Theme.colors.white,
  },
  cardPressed: {
    borderColor: Theme.colors.purple[500],
  },
  textColumn: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  description: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  muted: {
    opacity: 0.6,
  },
  soonPill: {
    backgroundColor: Theme.colors.purple[50],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  soonText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
});

export default MethodStep;
