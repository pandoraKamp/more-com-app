import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import SelectTicketRow from './SelectTicketRow';

import { Theme } from '@theme';
import { ShareRow } from '../../../helpers/ticketShareRules';

interface SelectStepProps {
  rows: ShareRow[];
  selected: string[];
  onToggle: (ticketId: string) => void;
  onToggleAll: () => void;
  onContinue: () => void;
  onCancelShare: (ticketId: string) => void;
}

/** Step 2: pick the available tickets; shared ones are locked and can be cancelled from here. */
const SelectStep = ({ rows, selected, onToggle, onToggleAll, onContinue, onCancelShare }: SelectStepProps) => {
  const t = useT();
  const noneAvailable = !rows.some((row) => row.state === 'available');
  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
        <Pressable onPress={onToggleAll} disabled={noneAvailable} style={styles.selectAll}>
          {({ pressed }) => (
            <Text style={[styles.selectAllText, pressed && styles.pressedText, noneAvailable && styles.disabledText]}>
              {t('Select all')}
            </Text>
          )}
        </Pressable>
        <Spacer spacing={16} />
        {rows.map((row, index) => (
          <SelectTicketRow
            key={row.ticket.id}
            row={row}
            isSelected={selected.includes(String(row.ticket.id))}
            isLast={index === rows.length - 1}
            onToggle={onToggle}
            onCancelShare={onCancelShare}
          />
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton primaryLabel={t('Continue')} onPress={onContinue} isDisabled={selected.length === 0} />
      </View>
    </>
  );
};

const skeletonRow = (key: string) => ({
  key,
  flexDirection: 'row' as const,
  marginBottom: 24,
  children: [
    { key: `${key}-check`, width: 24, height: 24, marginRight: 8 },
    { key: `${key}-image`, width: 64, height: 64, borderRadius: 8, marginRight: 16 },
    { key: `${key}-text`, width: 160, height: 64 },
  ],
});

/** Shown while the flow loads the share status on open. */
export const SelectStepSkeleton = () => (
  <SkeletonContent
    isLoading={true}
    layout={[
      { key: 'title', width: 160, height: 20, marginBottom: 8 },
      { key: 'counter', width: 80, height: 14, marginBottom: 24 },
      skeletonRow('row1'),
      skeletonRow('row2'),
      skeletonRow('row3'),
    ]}
    boneColor={Theme.colors.grey[600]}
    containerStyle={styles.skeleton}
  />
);

const styles = StyleSheet.create({
  scrollView: {
    flexGrow: 0,
    flexShrink: 1,
  },
  selectAll: {
    alignSelf: 'flex-start',
  },
  selectAllText: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  pressedText: {
    color: Theme.colors.purple[900],
  },
  disabledText: {
    color: Theme.colors.darkBlue[200],
  },
  footer: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.grey[500],
  },
  skeleton: {
    alignItems: 'flex-start',
  },
});

export default SelectStep;
