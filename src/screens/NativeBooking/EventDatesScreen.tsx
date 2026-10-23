import React, { useCallback, useRef } from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetBackdropProps } from '@gorhom/bottom-sheet';

import type { MappedEventDate } from '../../api/getEventDetails';

import EventDatesPanel from './EventDatesPanel';
import EventDatesCalendar from './EventDatesCalendar';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import { NATIVE_BOOKING_ROUTES } from '../../constants/routes';

type Props = {
  navigation: any;
};

const EventDatesScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const calendarSheetRef = useRef<BottomSheetModal>(null);

  const onDateSelected = (date: MappedEventDate) => {
    calendarSheetRef.current?.dismiss();
    navigation.navigate(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date });
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="close" />
    ),
    [],
  );

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <IconButton
          name={'chevron-left'}
          onPress={() => navigation.goBack()}
          size={24}
          color={Theme.colors.darkBlue[900]}
        />
        <IconButton
          name={'calendar'}
          onPress={() => calendarSheetRef.current?.present()}
          size={24}
          color={Theme.colors.darkBlue[900]}
        />
      </View>
      <EventDatesPanel onDateSelected={onDateSelected} />
      <BottomSheetModal
        ref={calendarSheetRef}
        snapPoints={[screenHeight - 64]}
        enableDynamicSizing={false}
        backdropComponent={renderBackdrop}
        enablePanDownToClose
        handleComponent={null}
      >
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Select a date</Text>
        </View>
        <EventDatesCalendar onDateSelected={onDateSelected} />
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.grey?.[600],
    backgroundColor: Theme.colors.white,
  },
  sheetHeader: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 12,
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetTitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
});

export default EventDatesScreen;
