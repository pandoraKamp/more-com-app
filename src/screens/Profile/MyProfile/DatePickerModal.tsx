import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { BottomSheetModal, BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import DatePicker, { DatePickerProps } from 'react-native-date-picker';
import { useT } from '@transifex/react';

import { parseDate } from '../helpers/formUtils';

export default function DatePickerModal({
  isVisible,
  selected,
  onSelect,
  onDismiss,
}: {
  isVisible: boolean;
  selected?: Date;
  onSelect: (date: Date) => void;
  onDismiss: () => void;
}) {
  const [date, setDate] = useState(parseDate(selected) ?? new Date());
  const bottomSheetModalRef = useRef<BottomSheetModal>(null);
  const t = useT();

  useEffect(() => {
    if (isVisible) {
      bottomSheetModalRef.current?.present();
    } else {
      bottomSheetModalRef.current?.dismiss();
    }
  }, [isVisible]);

  const onDone = useCallback(() => {
    onSelect(date);
    bottomSheetModalRef.current?.dismiss();
  }, [date, onSelect]);

  const onCancel = useCallback(() => {
    bottomSheetModalRef.current?.dismiss();
  }, []);

  // renders
  return (
    <BottomSheetModalProvider>
      <BottomSheetModal
        ref={bottomSheetModalRef}
        index={0}
        onDismiss={onDismiss}
        snapPoints={['35%']}
        handleIndicatorStyle={{ display: 'none' }}
        handleStyle={{ borderRadius: 0, padding: 0, height: 0 }}
        backgroundStyle={{ borderRadius: 0 }}
        handleComponent={() => (
          <View
            style={{
              flexDirection: 'row',
              width: '100%',
              justifyContent: 'space-between',
              padding: 16,
              borderBottomColor: 'lightgray',
              borderBottomWidth: 1,
            }}
          >
            <Pressable onPress={onCancel}>
              <Text>{t('Cancel')}</Text>
            </Pressable>
            <Pressable onPress={onDone}>
              <Text>{t('Done')}</Text>
            </Pressable>
          </View>
        )}
      >
        <DatePicker
          date={date}
          onDateChange={setDate}
          mode="date"
          style={{ alignSelf: 'center' }}
          maximumDate={new Date()}
          minimumDate={new Date('1900-02-01')}
          theme={'light'}
          {...(Platform.OS === 'android' && { androidVariant: 'nativeAndroid' } as Partial<DatePickerProps>)}
        />
      </BottomSheetModal>
    </BottomSheetModalProvider>
  );
}
