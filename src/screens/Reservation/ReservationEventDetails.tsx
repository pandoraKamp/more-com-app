import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import dayjs from 'dayjs';
import { CommonActions, useNavigation } from '@react-navigation/native';
import Config from 'react-native-config';
import { useT } from '@transifex/react';
import { useMutation } from '@tanstack/react-query';

import { deleteReservation } from '@api';
import { useReservationStore, useUserStore } from '@store';
import { logBreadcrumb } from '../../helpers/breadcrumbs';
import { logEvent, formatApiErrorParams } from '../../helpers/analyticsHelper';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';
import ReservationPrompt from './ReservationPrompt';
import { BottomSheetRef } from '@components/BottomSheet';

import { Theme } from '@theme';
import { COMMON_ROUTES, HOME_ROUTES, TAB_ROUTES } from '../../constants/routes';

const placeholderImage = require('../../../assets/images/placeholder.png');

const ReservationEventDetails = () => {
  const promptRef = useRef<BottomSheetRef>(null);
  const navigation = useNavigation();
  const t = useT();
  const eventDate = useReservationStore((state) => state.reservationData?.eventDate);
  const eventName = useReservationStore((state) => state.reservationData?.playTitle);
  const eventVenueName = useReservationStore((state) => state.reservationData?.venue?.name);
  const eventAddress = useReservationStore((state) => state.reservationData?.venue?.address);
  const eventCity = useReservationStore((state) => state.reservationData?.venue?.city);
  const customDate = useReservationStore((state) => state.reservationData?.customDate);
  const customTime = useReservationStore((state) => state.reservationData?.customTime);
  const eventLocation = `${eventVenueName}${eventAddress ? ` - ${eventAddress}, ${eventCity}` : null}`;
  const eventImageUrl = useReservationStore((state) => state.reservationData?.eventImage?.imageUrl);
  const language = useUserStore.getState().selectedLanguage.code;
  const playUrl = useReservationStore((state) => state.reservationData?.playUrl);
  const ticketNo = useReservationStore((state) => state.reservationData?.tickets?.length);
  const setCurrentUrl = useUserStore((state) => state.setCurrentUrl);
  const selectedCountry = useUserStore((state) => state.selectedCountry);
  const selectedLanguage = useUserStore((state) => state.selectedLanguage?.code);
  const reservationId = useReservationStore((state) => state.reservationId ?? state.reservationData?.reservationId);

  const deleteReservationMutation = useMutation({
    mutationFn: () => deleteReservation(reservationId!),
    onError: (error) => {
      logEvent('delete_reservation_failed', formatApiErrorParams(error, { reservationId }));
      logBreadcrumb('ReservationScreen: reservation delete failed', {
        category: 'error',
        level: 'error',
        metadata: { reservationId },
      });
    },
  });

  const handlePress = () => {
    if (playUrl) promptRef.current?.show();
  };

  const onContinueReservation = () => {
    promptRef.current?.hide();
  };

  const onLeaveReservation = () => {
    deleteReservationMutation.mutate();
    promptRef.current?.hide();
    setCurrentUrl(`${Config.MINI_SITE_URL}/${selectedCountry?.toLowerCase()}-${selectedLanguage}${playUrl}`);
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [
          {
            name: 'App',
            state: {
              index: 0,
              routes: [
                {
                  name: TAB_ROUTES.HOME_STACK,
                  state: {
                    index: 1,
                    routes: [
                      { name: HOME_ROUTES.HOME },
                      { name: COMMON_ROUTES.EVENT_DETAILS },
                    ],
                  },
                },
              ],
            },
          },
        ],
      }),
    );
  };
  const formatDate = (date: string, format: string) => dayjs(date).locale(language).format(format);
  const displayDate = customDate
    ? customTime
      ? `${customDate}, ${customTime}`
      : customDate
    : formatDate(dayjs(eventDate), 'D MMM YYYY, HH:mm');

  return (
    <>
      <View style={styles.container}>
        <View style={styles.simpleRow}>
          <FastImage
            source={{ uri: `https://www.more.com/getattachment/${eventImageUrl}/image.png` }}
            defaultSource={placeholderImage}
            style={styles.image}
          />
          <Spacer spacing={8} horizontal />
          <View style={{ flex: 1 }}>
            <Pressable onPress={handlePress}>
              <Text style={styles.eventName} numberOfLines={2}>
                {eventName}
              </Text>
            </Pressable>
            <View style={{ flexGrow: 1 }} />
            <OrderListItemRow title={displayDate} icon={'calendar'} />
            <OrderListItemRow title={eventLocation} icon={'location-marker'} />
          </View>
        </View>
        <Spacer spacing={16} />
        <Divider color={Theme.colors.grey[600]} />
        <Spacer spacing={8} />
        <View style={[styles.simpleRow, { paddingHorizontal: 2 }]}>
          <Text style={styles.ticketText}>{ticketNo > 1 ? t('Tickets') : t('Ticket')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.ticketNoText}>{ticketNo}</Text>
            <Spacer spacing={2} horizontal />
            <MoreIcons
              color={Theme.colors.purple[500]}
              size={24}
              name={ticketNo > 1 ? 'multiple-tickets' : 'profile-ticket'}
            />
          </View>
        </View>
      </View>
      <Spacer spacing={24} />
      <ReservationPrompt ref={promptRef} onPrimaryPress={onContinueReservation} onSecondaryPress={onLeaveReservation} />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
    padding: 8,
    marginHorizontal: 16,
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  image: {
    height: 84,
    width: 84,
    borderRadius: 4,
  },
  eventName: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
  ticketText: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  ticketNoText: {
    color: Theme.colors.purple[500],
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
});

export default ReservationEventDetails;
