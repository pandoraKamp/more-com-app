import { useT } from '@transifex/react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';
import ShareTicketCard from './ShareTicketCard';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { SeasonEvent } from '../../types/orderDetails';

interface ReleaseSeatEventStepProps {
  seasonEvents: SeasonEvent[];
  selectedSeasonEvents: string[];
  onEventPress: (compositeId: string | 'all') => void;
  onBack: () => void;
}

const ReleaseSeatEventStep = ({
  seasonEvents,
  selectedSeasonEvents,
  onEventPress,
  onBack,
}: ReleaseSeatEventStepProps) => {
  const t = useT();
  const selectableEvents = seasonEvents.filter((e) => e.releaseState === 1);

  return (
    <>
      <View style={styles.breadcrumb}>
        <Pressable onPress={onBack}>
          <Text style={styles.breadcrumbInactive}>{t('Season tickets')}</Text>
        </Pressable>
        <MoreIcons name="chevron-right" color={Theme.colors.darkBlue[200]} size={24} />
        <Text style={styles.breadcrumbActive}>{t('Events')}</Text>
      </View>
      {seasonEvents.length > 1 && selectableEvents.length > 1 ? (
        <>
          <Spacer spacing={16} />
          <Pressable onPress={onEventPress.bind(null, 'all')}>
            {({ pressed }) => (
              <Text style={pressed ? styles.pressedText : styles.pressableText}>
                {selectedSeasonEvents.length === selectableEvents.length ? t('Unselect all') : t('Select all')}
              </Text>
            )}
          </Pressable>
        </>
      ) : null}
      <Spacer spacing={16} />
      {seasonEvents.map((event) => (
        <ShareTicketCard
          key={event.compositeId}
          ticket={event}
          selectedTickets={selectedSeasonEvents}
          onPress={onEventPress.bind(null, event.compositeId)}
          mode={'tickets'}
          actionMode={'release_ticket'}
          isDisabled={event.releaseState !== 1}
        />
      ))}
    </>
  );
};

const styles = StyleSheet.create({
  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbActive: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  breadcrumbInactive: {
    color: Theme.colors.darkBlue[200],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  pressableText: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  pressedText: {
    color: Theme.colors.purple[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
});

export default ReleaseSeatEventStep;
