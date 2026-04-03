import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { Control, Controller } from 'react-hook-form';
import Label from './Label';
import { Theme } from '@theme';
import { formatDate, parseDate } from '../helpers/formUtils';

type DatePickerFieldProps = {
  control: Control<any>;
  name: string;
  label: string;
  placeholder: string;
  onShow: (currentDate: Date | null) => void;
};


const DatePickerField: React.FC<DatePickerFieldProps> = (props) => {
  const { control, name, label, placeholder, onShow } = props;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value } }) => {
        const parsedValue = parseDate(value);
        return (
          <View>
            <Label label={label}>
              <Pressable onPress={() => onShow(parsedValue)}>
                <Text
                  style={[
                    styles.placeholder,
                    value ? { color: Theme.colors.darkBlue[900] } : { color: Theme.colors.darkBlue[100] },
                  ]}
                >
                  {value ? formatDate(parsedValue) : placeholder}
                </Text>
              </Pressable>
            </Label>
          </View>
        );
      }}
    />
  );
};

const styles = StyleSheet.create({
  placeholder: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
  },
});

export default DatePickerField;
