import React, { useState } from 'react';
import { Keyboard, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import DatePicker from 'react-native-date-picker';
import { useT } from '@transifex/react';

import { formatDate, parseDate } from '../../screens/Profile/helpers/formUtils';
import { Theme } from '@theme';

export interface DateFieldProps {
  label: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  helperText?: string;
  status?: 'default' | 'warning' | 'error';
  minimumDate?: Date;
  maximumDate?: Date;
}

const DateField: React.FC<DateFieldProps> = ({
  label,
  required,
  value,
  onChange,
  helperText,
  status,
  minimumDate,
  maximumDate,
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [pendingDate, setPendingDate] = useState<Date>(new Date());
  const t = useT();

  const handleOpen = () => {
    Keyboard.dismiss();
    const parsed = parseDate(value);
    setPendingDate(parsed instanceof Date && !isNaN(parsed.getTime()) ? parsed : new Date());
    setShowPicker(true);
  };

  const handleDone = () => {
    onChange(formatDate(pendingDate));
    setShowPicker(false);
  };

  const fs = fieldStyles(status, helperText);

  return (
    <>
      <Pressable onPress={handleOpen} style={fs.container}>
        {value ? (
          <Text style={fs.floatingLabel}>
            {label}
            {required ? <Text style={fs.star}>{'*'}</Text> : null}
          </Text>
        ) : null}
        <View style={fs.inputContainer}>
          {value ? (
            <Text style={fs.value}>{value}</Text>
          ) : (
            <Text
              style={[fs.placeholder, { color: helperText ? Theme.colors.red[500] : Theme.colors.darkBlue[300] }]}
              numberOfLines={1}
            >
              {label}
              {required ? <Text style={fs.star}>{'*'}</Text> : null}
            </Text>
          )}
        </View>
        {helperText && status === 'error' ? (
          <View>
            <View style={{ height: 4 }} />
            <Text style={fs.helper}>{helperText}</Text>
          </View>
        ) : null}
      </Pressable>

      <Modal
        visible={showPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPicker(false)}
        onDismiss={() => Keyboard.dismiss()}
      >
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
                  minimumDate={minimumDate}
                  maximumDate={maximumDate}
                  style={{ height: 200, width: '100%' }}
                />
              ) : (
                <DatePicker
                  date={pendingDate}
                  onDateChange={setPendingDate}
                  mode="date"
                  minimumDate={minimumDate}
                  maximumDate={maximumDate}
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

const fieldStyles = (status: 'default' | 'warning' | 'error' | undefined, helperText: string | undefined) => {
  const isError = status === 'error';
  const borderColor = isError ? Theme.colors.red[500] : Theme.colors.darkBlue[300];
  return StyleSheet.create({
    container: {
      height: helperText && isError ? 66 : 48,
    },
    floatingLabel: {
      position: 'absolute',
      top: -10,
      left: 10,
      backgroundColor: Theme.colors.white,
      paddingHorizontal: 2,
      fontSize: 12,
      color: isError ? Theme.colors.red[500] : Theme.colors.darkBlue[300],
      fontFamily: Theme.fonts.fontFamily.normal,
      zIndex: 1,
    },
    star: {
      color: Theme.colors.red[500],
    },
    inputContainer: {
      height: 48,
      borderWidth: 1,
      borderColor,
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      backgroundColor: Theme.colors.white,
    },
    value: {
      color: Theme.colors.darkBlue[900],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body2,
    },
    placeholder: {
      color: Theme.colors.darkBlue[300],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body2,
    },
    helper: {
      color: Theme.colors.red[500],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.overline,
    },
  });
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
