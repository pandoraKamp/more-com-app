import React, { useEffect, useRef } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import type { PickListOption } from '../../types/reservation';
import { useT } from '@transifex/react';

type PicklistFieldProps = {
  label: string;
  required?: boolean;
  options: PickListOption[];
  value: string;
  helperText: string;
  onChange: (v: string) => void;
  onSelect?: () => void;
};

const PicklistField = ({ label, required, options, value, helperText, onChange, onSelect }: PicklistFieldProps) => {
  const t = useT();
  const bottomSheetRef = useRef<BottomSheetRef>(null);

  const selectedOption =
    options.find((o) => o.optionValue === value) ?? (options.length === 1 ? options[0] : undefined);

  useEffect(() => {
    if (options.length === 1 && !value) {
      onChange(options[0].optionValue);
    }
  }, [options.length]);

  const isEditable = options.length === 0 || options.length > 1;
  const styles = createStyles(helperText, isEditable);

  const handlePress = () => {
    if (!isEditable) return;
    Keyboard.dismiss();
    bottomSheetRef.current?.show();
  };

  return (
    <View>
      <Pressable style={[styles.inputContainer, !isEditable && styles.disabledInput]} onPress={handlePress}>
        {selectedOption ? (
          <Text style={[styles.floatingLabel, helperText && isEditable && styles.requiredColor]}>
            {label}
            {required ? <Text style={styles.requiredColor}>{'*'}</Text> : null}
          </Text>
        ) : null}
        <Text
          style={[styles.selectText, !selectedOption && styles.placeholderText, !isEditable && styles.disabledText]}
          numberOfLines={1}
        >
          {selectedOption ? selectedOption.displayText : label}
          {!selectedOption && required ? <Text style={styles.requiredColor}>{'*'}</Text> : null}
        </Text>
        <MoreIcons
          name={isEditable ? 'chevron-down' : 'check'}
          size={24}
          color={isEditable ? Theme.colors.darkBlue[900] : Theme.colors.green[500]}
        />
      </Pressable>
      {helperText && isEditable ? (
        <View>
          <Spacer spacing={4} />
          <Text style={styles.helper}>{helperText}</Text>
        </View>
      ) : null}

      <BottomSheet ref={bottomSheetRef} title={label} scrollable>
        {options.length > 0 ? (
          options.map((option) => {
            const isSelected = option.optionValue === value;
            return (
              <Pressable
                key={option.dynamicPickListOptionID}
                style={({ pressed }) => [
                  styles.optionRow,
                  pressed && styles.optionRowPressed,
                  isSelected && styles.optionSelected,
                ]}
                onPress={() => {
                  onChange(option.optionValue);
                  bottomSheetRef.current?.hide();
                  onSelect?.();
                }}
              >
                <Text style={styles.optionText}>{option.displayText}</Text>
              </Pressable>
            );
          })
        ) : (
          <View style={styles.optionRow}>
            <Text style={styles.optionText}>{t('No results found.')}</Text>
          </View>
        )}
      </BottomSheet>
    </View>
  );
};

const createStyles = (helperText: string, isEditable: boolean) =>
  StyleSheet.create({
    inputContainer: {
      height: 48,
      borderWidth: 1,
      borderColor: helperText ? Theme.colors.red[500] : Theme.colors.darkBlue[300],
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      backgroundColor: Theme.colors.white,
    },
    disabledInput: {
      backgroundColor: Theme.colors.grey[200],
      borderColor: Theme.colors.grey[600],
    },
    floatingLabel: {
      position: 'absolute',
      top: -10,
      left: 10,
      backgroundColor: Theme.colors.white,
      paddingHorizontal: 2,
      fontSize: Theme.fonts.fontSize.overline,
      color: Theme.colors.darkBlue[300],
      fontFamily: Theme.fonts.fontFamily.normal,
      zIndex: 1,
    },
    requiredColor: {
      color: Theme.colors.red[500],
    },
    selectText: {
      flex: 1,
      color: Theme.colors.darkBlue[900],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body2,
    },
    placeholderText: {
      color: helperText && isEditable ? Theme.colors.red[500] : Theme.colors.darkBlue[300],
    },
    disabledText: {
      color: Theme.colors.darkBlue[300],
    },
    helper: {
      color: Theme.colors.red[500],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.overline,
    },
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      paddingHorizontal: 8,
      borderRadius: 4,
      height: 40
    },
    optionRowPressed: {
      backgroundColor: '#FAF8FD',
    },
    optionSelected: {
      backgroundColor: Theme.colors.purple[50],
    },
    optionText: {
      color: Theme.colors.darkBlue[900],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body2,
      lineHeight: 22,
    },
  });

export default PicklistField;
