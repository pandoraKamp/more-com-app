import React, { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Modal from 'react-native-modal';
import DatePicker from 'react-native-date-picker';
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
  const t = useT();

  const onDone = useCallback(() => {
    onSelect(date);
    onDismiss();
  }, [date, onSelect, onDismiss]);

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={onDismiss}
      onSwipeComplete={onDismiss}
      swipeDirection="down"
      style={{ justifyContent: 'flex-end', margin: 0 }}
    >
      <View style={{ backgroundColor: 'white', borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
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
          <Pressable onPress={onDismiss}>
            <Text>{t('Cancel')}</Text>
          </Pressable>
          <Pressable onPress={onDone}>
            <Text>{t('Done')}</Text>
          </Pressable>
        </View>
        <View style={{ alignItems: 'center', paddingBottom: 20 }}>
          <DatePicker
            date={date}
            onDateChange={setDate}
            mode="date"
            maximumDate={new Date()}
            minimumDate={new Date('1900-02-01')}
            style={{ height: 200 }}
          />
        </View>
      </View>
    </Modal>
  );
}
