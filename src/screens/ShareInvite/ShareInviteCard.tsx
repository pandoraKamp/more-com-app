import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import { useUserStore } from '@store';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import OrderDetails from '@screens/Orders/OrderDetails';
import { formatEventDateTime } from '../../utils/orderDetailsHelpers';

import { Theme } from '@theme';
import type { ShareInviteEvent } from '../../types/ticketShares';

const placeholderImage = require('../../../assets/images/placeholder.png');

type ShareInviteCardProps = {
  event: ShareInviteEvent | null;
  ticketCount: number;
};

const ShareInviteCard = ({ event, ticketCount }: ShareInviteCardProps) => {
  const language = useUserStore((s) => s.selectedLanguage?.code);
  const fontScale = useUserStore((s) => s.fontScale);

  const image = event?.imageUrl ? (
    <FastImage source={{ uri: event.imageUrl }} defaultSource={placeholderImage} style={styles.image} />
  ) : null;
  // An empty arrivalTime selects the format with the time.
  const date = event?.dateTime ? formatEventDateTime({ eventDateTime: event.dateTime, language, arrivalTime: '' }) : '';

  return (
    <View style={styles.container}>
      <OrderDetails
        imageComponent={image}
        horizontalSpacer={image ? 8 : 0}
        verticalSpacer={0}
        title={
          <Text style={styles.title} numberOfLines={2}>
            {event?.title ?? ''}
          </Text>
        }
        date={date}
        dateIcon="calendar"
        companyName={event?.venue ?? ''}
        companyIcon="location-marker"
      />
      <Spacer spacing={8} />
      <Divider color={Theme.colors.grey[600]} />
      <Spacer spacing={8} />
      <View style={styles.count}>
        <Text style={styles.countText}>{ticketCount}</Text>
        <Spacer spacing={2} horizontal />
        <MoreIcons name="ticket" size={26 * fontScale} color={Theme.colors.purple[500]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    backgroundColor: Theme.colors.white,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
    padding: 8,
  },
  image: {
    height: 84,
    width: 84,
    borderRadius: 4,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[500],
    includeFontPadding: false,
  },
});

export default ShareInviteCard;
