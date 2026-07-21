import React, { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import DatePicker from 'react-native-date-picker';
import { useT } from '@transifex/react';

import CustomField from './CustomField';

import { formatDate, parseDate } from '../../screens/Profile/helpers/formUtils';
import { Theme } from '@theme';

export interface DateFieldProps {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  helperText?: string;
  status?: 'default' | 'warning' | 'error';
}

const DateField: React.FC<DateFieldProps> = ({ label, required, value, onChange, helperText, status }) => {
  const [showPicker, setShowPicker] = useState(false);
  const [pendingDate, setPendingDate] = useState<Date>(new Date());
  const t = useT();

  const handleOpen = () => {
    const parsed = parseDate(value);
    setPendingDate(parsed instanceof Date && !isNaN(parsed.getTime()) ? parsed : new Date());
    setShowPicker(true);
  };

  const handleDone = () => {
    onChange(formatDate(pendingDate));
    setShowPicker(false);
  };

  return (
    <>
      <Pressable onPress={handleOpen}>
        <CustomField
          label={label}
          value={value}
          placeholder={label}
          required={required}
          editable={false}
          pointerEvents="none"
          helperText={helperText}
          status={status}
        />
      </Pressable>

      <Modal visible={showPicker} transparent animationType="fade" onRequestClose={() => setShowPicker(false)}>
        <View style={styles.dateModalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowPicker(false)} />
          <View style={styles.dateModalContent}>
            <View style={styles.dateModalHeader}>
              <Pressable onPress={() => setShowPicker(false)}>
                <Text style={styles.dateModalAction}>{t('Cancel')}</Text>
              </Pressable>
              <Pressable onPress={handleDone}>
                <Text style={[styles.dateModalAction, styles.dateModalDone]}>{t('Done')}</Text>
              </Pressable>
            </View>
            <View style={styles.datePickerContainer}>
              {Platform.OS === 'ios' ? (
                <DateTimePicker
                  value={pendingDate}
                  onChange={(_: DateTimePickerEvent, selectedDate?: Date) => {
                    if (selectedDate) setPendingDate(selectedDate);
                  }}
                  mode="date"
                  display="spinner"
                  style={{ height: 200, width: '100%' }}
                />
              ) : (
                <DatePicker
                  date={pendingDate}
                  onDateChange={setPendingDate}
                  mode="date"
                  style={{ height: 200 }}
                  theme="light"
                />
              )}
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  dateModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  dateModalContent: {
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  dateModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.grey[300],
  },
  dateModalAction: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  dateModalDone: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
  datePickerContainer: {
    alignItems: 'center',
    paddingBottom: 20,
  },
});

export default DateField;
