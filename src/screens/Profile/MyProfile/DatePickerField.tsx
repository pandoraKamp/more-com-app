import React, { useEffect, useState } from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { Controller } from 'react-hook-form';
import Label from './Label';
import { Theme } from '@theme';
import { formatDate, parseDate } from '../helpers/formUtils';

const DatePickerField = ({ control, name, label, placeholder, onShow }) => {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { value, onChange } }) => {
        const parsedValue = parseDate(value);

        return (
          <View>
            <Label label={label}>
              <Pressable onPress={() => onShow(onChange)}>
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
    fontSize: 16,
    fontWeight: Theme.fonts.fontWeight.regular,
  },
});

export default DatePickerField;
