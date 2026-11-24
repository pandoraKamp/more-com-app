import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';

interface ShareLabelProps {
  kind: 'pending' | 'accepted';
  name?: string | null;
}

/** D7: a cyan pill once the recipient accepted, teal text while the share waits. */
const ShareLabel = ({ kind, name }: ShareLabelProps) => {
  const t = useT();
  if (kind === 'accepted') {
    return (
      <View style={styles.pill}>
        <Text style={styles.pillText} numberOfLines={1}>
          {t('Shared with {name}', { name: name ?? '' })}
        </Text>
      </View>
    );
  }
  return (
    <Text style={styles.pendingText} numberOfLines={1}>
      {t('Shared, not accepted yet')}
    </Text>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexShrink: 1,
    backgroundColor: Theme.colors.oceanBlue[500],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pillText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  pendingText: {
    flexShrink: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.oceanBlue[700],
  },
});

export default ShareLabel;
