import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';

import { useEventDetailsStore, useUserStore } from '@store';
import { formatEventDateTime } from '@utils/orderDetailsHelpers';
import { getFindReservationUrl } from '../../../helpers/reservationUrlUtils';

import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import ButtonPair from '@components/buttons/ButtonPair';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../../types/eventDetails';
import { NATIVE_BOOKING_ROUTES } from '../../../constants/routes';
import type { EventDatesParams } from '../../NativeBooking/EventDatesScreen';

type EventDetailsButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  /**
   * The dates this button is for. Defaults to the event group's dates in the shared store; pages
   * with their own dates (venue) must pass them, since the store may still hold another event's.
   */
  dates?: MappedEventDate[];
};

const EventDetailsButton = ({ label, onPress, loading = false, dates: ownDates }: EventDetailsButtonProps) => {
  const t = useT();
  const navigation = useNavigation<any>();
  const storeDates = useEventDetailsStore((state) => state.dates ?? []);
  const dates = ownDates ?? storeDates;
  const sortedDates = [...dates].sort((a, b) => a.lowestPrice - b.lowestPrice);
  const isStreaming = useEventDetailsStore((state) => state.content?.isStreaming ?? false);
  const isSingleDate = sortedDates.length === 1 || sortedDates.every((date) => date.date === sortedDates[0].date);
  // const hasSinglePrice = sortedDates.every((date) => date.lowestPrice === sortedDates[0].lowestPrice);
  const visiblePrice = `From ${Number(sortedDates[0]?.lowestPrice)?.toFixed(2)}€`;
  const isEventSoldOut = sortedDates.every((date) => date.soldOut);
  const isBookingInactive = sortedDates.every((date) => date.isBookingInactive);
  const isEventCompleted = sortedDates.every((date) => date.endDate < new Date().toISOString());
  const streamingPageUrl = sortedDates.find((date) => date.streamingPageUrl)?.streamingPageUrl ?? null;
  const languageCode = useUserStore((state) => state.selectedLanguage?.code);
  const nowIso = new Date().toISOString();
  const renewDate = sortedDates.find((date) => date.isRenewEnabled && date.date >= nowIso) ?? null;
  const selectedLanguage = useUserStore((state) => state.selectedLanguage.code);
  const isMultipleVenues = sortedDates.some((date) => date.venue.id !== sortedDates[0].venue.id);
  const showStreamingInfo = isStreaming && streamingPageUrl;
  const subtitle = isEventSoldOut
    ? t('No tickets available')
    : showStreamingInfo
    ? t('Online')
    : isSingleDate
    ? formatEventDateTime({ eventDateTime: dates[0]?.date, language: selectedLanguage })
    : isMultipleVenues
    ? t('Multiple venues')
    : t('Multiple dates available');

  // No dates at all (none announced or none on sale): the checks below would read an empty list as completed
  if (!sortedDates.length) {
    return (
      <View style={styles.container}>
        <Text style={styles.subtitle}>{t('No dates available')}</Text>
      </View>
    );
  }

  if (isEventCompleted) {
    return (
      <View style={styles.container}>
        <Text style={styles.subtitle}>{t('The event has been completed')}</Text>
      </View>
    );
  }

  if (isBookingInactive) {
    return (
      <View style={styles.container}>
        <Text style={styles.subtitle}>{t(`The event's presale has ended`)}</Text>
      </View>
    );
  }

  if (renewDate) {
    // One date: straight to its renewal page. Several: pick the date first (EventDatesScreen in renew
    // mode), and the chosen row opens that date's renewal page.
    const onRenewPress = () => {
      if (dates.length === 1) {
        Linking.openURL(getFindReservationUrl(dates[0].eventGuid));
      } else {
        const params: EventDatesParams = { mode: 'renew' };
        navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES, params);
      }
    };

    return (
      <View style={styles.container}>
        <View style={{ flex: 1 }}>
          {renewDate.forbidNewBookingsWhileRenewEnabled ? (
            <SecondaryButton label={t('Renew')} onPress={onRenewPress} />
          ) : (
            <ButtonPair
              primaryLabel={label}
              secondaryLabel={t('Renew')}
              onSecondaryPress={onRenewPress}
              onPrimaryPress={onPress}
              isPrimaryDisabled={isEventSoldOut}
              isLoading={loading}
              horizontal
            />
          )}
        </View>
      </View>
    );
  }

  if (isEventSoldOut) {
    return (
      <View style={styles.container}>
        <View style={{ flex: 1 }}>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        <PrimaryButton primaryLabel={label} onPress={onPress} isDisabled={true} fitContent />
      </View>
    );
  }

  if (showStreamingInfo) {
    return (
      <View style={styles.simpleContainer}>
        <Text style={styles.price}>{visiblePrice}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <Spacer spacing={16} />
        <ButtonPair
          primaryLabel={t('Tickets')}
          secondaryLabel={t('Watch Online')}
          onSecondaryPress={() => Linking.openURL(streamingPageUrl)}
          onPrimaryPress={onPress}
          isPrimaryDisabled={isEventSoldOut}
          horizontal
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={{ flex: 1 }}>
        <Text style={styles.price}>{visiblePrice}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <PrimaryButton primaryLabel={label} onPress={onPress} isLoading={loading} fitContent />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.white,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.grey[600],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  simpleContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.grey[600],
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
  },
  price: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body2,
    includeFontPadding: false,
  },
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    includeFontPadding: false,
  },
});

export default EventDetailsButton;
