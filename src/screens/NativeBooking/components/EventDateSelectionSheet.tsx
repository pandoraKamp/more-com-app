import React, { forwardRef, useCallback, useRef, useState } from 'react';
import { View, Text, StyleSheet, useWindowDimensions, Animated, Platform } from 'react-native';
import { useEventDetailsBanner } from '../../Details/components/useEventDetailsBanner';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';
import { BottomSheetFlatList, BottomSheetModal, BottomSheetBackdrop } from '@gorhom/bottom-sheet';
import type { BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import LinearGradient from 'react-native-linear-gradient';

import { useEventDetailsStore, useUserStore } from '@store';
import type { MappedEventDate } from '../../../types/eventDetails';

import { BottomSheetRef } from '@components/BottomSheet';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import EventDateRow from './EventDateRow';
import DateChangeConfirmSheet from './DateChangeConfirmSheet';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';

import { Theme } from '@theme';
import { formatDateTimeLabel } from '../helpers/dateLabels';

// Rows that fill the sheet below the banner on a tall phone (~90px each). Only
// these render while the sheet slides up; the rest once it has settled, so the
// open animation doesn't compete with building ~40 rows on the JS thread.
const ROWS_WHILE_OPENING = 8;

type Props = {
  currentDate: MappedEventDate;
  selectedSeatCount: number;
  onDateConfirmed: (date: MappedEventDate) => void;
};

const EventDateSelectionSheet = forwardRef<BottomSheetRef, Props>(
  ({ currentDate, selectedSeatCount, onDateConfirmed }, ref) => {
    const t = useT();
    const { width, height: screenHeight } = useWindowDimensions();
    const rawBannerUrl = useEventDetailsStore((s) => s.content?.bannerUrl);
    const { bannerImageUrl } = useEventDetailsBanner(rawBannerUrl ?? undefined, new Animated.Value(0));
    const content = useEventDetailsStore((s) => s.content);
    // No event group content for venue dates: title by the date's own play
    const title = useEventDetailsStore((s) => s.content?.title) ?? currentDate?.playTitle;
    const allDates = useEventDetailsStore((s) => s.dates);
    const selectedLanguage = useUserStore((s) => s.selectedLanguage.code);
    const availableDates = allDates.filter((d) => !d.soldOut);
    const [pendingDate, setPendingDate] = useState<MappedEventDate | null>(null);
    const [isSettled, setIsSettled] = useState(false);
    const listData = isSettled ? availableDates : availableDates.slice(0, ROWS_WHILE_OPENING);
    const confirmSheetRef = useRef<BottomSheetRef>(null);
    const modalRef = useRef<BottomSheetModalMethods>(null);
    const isPresentedRef = useRef(false);
    const displayDate = currentDate ? formatDateTimeLabel(currentDate, selectedLanguage, 'DD MMM YYYY') : '';
    const eventLocation = currentDate?.venue?.name;

    // Expose show/hide via forwardRef
    React.useImperativeHandle(ref, () => ({
      show: () => {
        isPresentedRef.current = true;
        modalRef.current?.present();
      },
      hide: () => {
        if (isPresentedRef.current) {
          isPresentedRef.current = false;
          modalRef.current?.dismiss();
        }
      },
    }));

    const handleRowPress = (tapped: MappedEventDate) => {
      if (tapped.eventId === currentDate.eventId) return;
      if (!selectedSeatCount || selectedSeatCount === 0) {
        modalRef.current?.dismiss();
        onDateConfirmed(tapped);
        return;
      }
      setPendingDate(tapped);
      confirmSheetRef.current?.show();
    };

    const handleConfirm = () => {
      if (!pendingDate) return;
      confirmSheetRef.current?.hide();
      isPresentedRef.current = false;
      modalRef.current?.dismiss();
      onDateConfirmed(pendingDate);
    };

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="close" />
      ),
      [],
    );

    const renderItem = useCallback(
      ({ item }: { item: MappedEventDate }) => (
        <EventDateRow
          date={item}
          title={content?.title ?? item.playTitle}
          selectedLanguage={selectedLanguage}
          isCurrentDate={item.eventId === currentDate.eventId}
          onPress={handleRowPress}
        />
      ),
      [content?.title, selectedLanguage, currentDate.eventId, selectedSeatCount],
    );

    const renderSeparator = useCallback(
      () => (
        <View style={styles.separator}>
          <Spacer spacing={12} />
          <Divider color={Theme.colors.grey[600]} />
          <Spacer spacing={12} />
        </View>
      ),
      [],
    );

    const ListHeader = (
      <>
        {bannerImageUrl ? (
          <View>
            <FastImage
              source={{ uri: bannerImageUrl }}
              style={[styles.banner, { width }]}
              resizeMode={FastImage.resizeMode.cover}
            />
            <LinearGradient colors={['transparent', 'black']} style={styles.gradient} />
            <View style={styles.bannerInfo}>
              <Text style={styles.bannerTitle} numberOfLines={2}>
                {title}
              </Text>
              <Spacer spacing={8} />
              {displayDate ? (
                <OrderListItemRow title={displayDate} icon={'calendar'} color={Theme.colors.white} />
              ) : null}
              <OrderListItemRow title={eventLocation} icon={'location-marker'} color={Theme.colors.white} />
            </View>
          </View>
        ) : null}
        <Spacer spacing={20} />
        <Text style={styles.datesTitle}>{t('Available dates')}</Text>
        <Spacer spacing={18} />
      </>
    );

    return (
      <>
        <BottomSheetModal
          ref={modalRef}
          enableDynamicSizing={false}
          snapPoints={[screenHeight - 64]}
          enablePanDownToClose
          backdropComponent={renderBackdrop}
          handleComponent={null}
          style={styles.container}
          backgroundStyle={styles.background}
          onChange={(index) => {
            if (index >= 0) setIsSettled(true);
          }}
          onDismiss={() => {
            isPresentedRef.current = false;
            setIsSettled(false);
          }}
        >
          <BottomSheetFlatList
            bounces={false}
            showsVerticalScrollIndicator={false}
            data={listData}
            initialNumToRender={ROWS_WHILE_OPENING}
            keyExtractor={(item) => item.eventId}
            renderItem={renderItem}
            ItemSeparatorComponent={renderSeparator}
            ListHeaderComponent={ListHeader}
            ListFooterComponent={<Spacer spacing={48} />}
            contentContainerStyle={styles.listContent}
          />
        </BottomSheetModal>

        <DateChangeConfirmSheet
          ref={confirmSheetRef}
          currentDate={currentDate}
          pendingDate={pendingDate}
          selectedSeatCount={selectedSeatCount}
          selectedLanguage={selectedLanguage}
          onConfirm={handleConfirm}
          onCancel={() => confirmSheetRef.current?.hide()}
        />
      </>
    );
  },
);

const styles = StyleSheet.create({
  // Clip the scrolling content to the rounded top: the banner's own radius
  // scrolls away with it, leaving the rows' square corners exposed.
  container: { borderTopLeftRadius: 16, borderTopRightRadius: 16, overflow: 'hidden' },
  background: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  listContent: {
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
  },
  banner: {
    height: 222,
    borderTopRightRadius: 16,
    borderTopLeftRadius: 16,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: Platform.OS === 'ios' ? 222 : 110,
  },
  bannerTitle: {
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
  },
  datesTitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    paddingHorizontal: 16,
  },
  bannerInfo: {
    paddingHorizontal: 16,
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
  },
  separator: {
    paddingHorizontal: 16,
  },
  confirmWarning: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[300],
  },
  confirmDate: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  confirmVenue: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.grey[900],
    marginTop: 4,
  },
});

export default EventDateSelectionSheet;
