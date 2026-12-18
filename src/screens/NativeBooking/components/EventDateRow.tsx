import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import dayjs from 'dayjs';

import type { MappedEventDate } from '../../../types/eventDetails';
import { Theme } from '@theme';
import { formatDateRowTime } from '../helpers/dateLabels';

type Props = {
  date: MappedEventDate;
  title?: string;
  selectedLanguage: string;
  isCurrentDate?: boolean;
  onPress: (date: MappedEventDate) => void;
};

const EventDateRow: React.FC<Props> = ({ date, title, selectedLanguage, isCurrentDate, onPress }) => {
  const t = useT();
  const isSoldOut = date.soldOut;
  const isOffer = date.hasOffer;

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={() => !isSoldOut && onPress(date)}
      activeOpacity={1}
      disabled={isSoldOut || date.isBookingInactive}
    >
      <View
        style={[
          styles.dateBox,
          { borderLeftColor: !isSoldOut && date.isBookingInactive ? Theme.colors.grey[600] : date.availabilityColor },
        ]}
      >
        <Text style={styles.dateMonth}>{dayjs(date.date).locale(selectedLanguage).format('MMM')}</Text>
        <Text style={styles.dateDay}>{dayjs(date.date).locale(selectedLanguage).format('DD')}</Text>
        <Text style={styles.dateGreyDay}>{dayjs(date.date).locale(selectedLanguage).format('ddd')}</Text>
      </View>

      <View style={styles.info}>
        <Text style={styles.eventName} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.venueCity} numberOfLines={1}>
          {formatDateRowTime(date)}
          {date.venue.city ? `, ${date.venue.city}` : `, ${date.venue.name}`}
        </Text>
        <Text style={styles.price} numberOfLines={1}>
          {t('From')} {date.lowestPrice?.toFixed(2)}€
        </Text>
      </View>

      {isSoldOut ? (
        <View style={styles.soldOutBadge}>
          <Text style={styles.whiteText}>{t('Sold out')}</Text>
        </View>
      ) : null}
      {isOffer && !isCurrentDate ? (
        <View style={styles.offerBadge}>
          <Text style={styles.darkText}>{t('Offer')}</Text>
        </View>
      ) : null}
      {!isSoldOut && isCurrentDate ? (
        <View style={styles.currentBadge}>
          <Text style={styles.darkText}>{t('Current')}</Text>
        </View>
      ) : !isSoldOut && !isOffer && (date.availabilityPercentage ?? 100) < 50 ? (
        <View style={styles.limitedTicketsBadge}>
          <Text style={styles.whiteText}>{t('Limited Tickets')}</Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  dateBox: {
    alignItems: 'center',
    marginRight: 12,
    paddingHorizontal: 8,
    borderLeftWidth: 2,
  },
  dateDay: {
    fontSize: Theme.fonts.fontSize.h6,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  dateGreyDay: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.grey[900],
  },
  dateMonth: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[500],
  },
  info: {
    flex: 1,
    marginRight: 8,
    gap: 2,
  },
  eventName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    lineHeight: 20,
  },
  venueCity: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.grey[900],
    lineHeight: 20,
  },
  price: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    lineHeight: 17,
  },
  soldOutBadge: {
    backgroundColor: Theme.colors.red[500],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  offerBadge: {
    backgroundColor: Theme.colors.lime[500],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  currentBadge: {
    backgroundColor: Theme.colors.grey[400],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  limitedTicketsBadge: {
    backgroundColor: Theme.colors.orange[500],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  whiteText: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.white,
  },
  darkText: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
});

export default EventDateRow;
