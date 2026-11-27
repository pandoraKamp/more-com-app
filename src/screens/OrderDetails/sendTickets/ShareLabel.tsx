import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';
import { TICKET_LABEL_COLORS } from '../helpers/ticketLabel';

interface ShareLabelProps {
  kind: 'pending' | 'accepted';
  name?: string | null;
}

/** Both share labels are pills (owner, 2026-11-25, over D7): cyan once accepted, light cyan while the share waits. */
const ShareLabel = ({ kind, name }: ShareLabelProps) => {
  const t = useT();
  const colors = TICKET_LABEL_COLORS[kind];
  return (
    <View style={[styles.pill, { backgroundColor: colors.background }]}>
      <Text style={[styles.pillText, { color: colors.text }]} numberOfLines={1}>
        {kind === 'accepted' ? t('Shared with {name}', { name: name ?? '' }) : t('Shared, not accepted yet')}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: { flexShrink: 1, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 },
  pillText: { fontFamily: Theme.fonts.fontFamily.normal, fontSize: Theme.fonts.fontSize.caption },
});

export default ShareLabel;
