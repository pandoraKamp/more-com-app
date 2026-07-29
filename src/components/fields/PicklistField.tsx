import React, { useEffect } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import DropdownField from '@components/fields/DropdownField';
import { MoreIcons } from '@components/icons';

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
  const { width: screenWidth } = useWindowDimensions();
  const t = useT();
  const selectedOption =
    options.find((o) => o.optionValue === value) ?? (options.length === 1 ? options[0] : undefined);

  useEffect(() => {
    if (options.length === 1 && !value) {
      onChange(options[0].optionValue);
    }
  }, [options.length]);
  const expandedHeight = options.length === 0 ? 60 : Math.min((options.length + 1) * 32, 280);
  const isEditable = options.length === 0 || options.length > 1;
  const styles = createStyles(helperText, isEditable);

  return (
    <View>
      <DropdownField
        expandedWidth={screenWidth - 64}
        expandedHeight={expandedHeight}
        editable={isEditable}
        helperText={helperText}
        expandedComponent={(close) => (
          <ScrollView bounces={false}>
            {options.length > 0 ? (
              options.map((option) => (
                <Pressable
                  key={option.dynamicPickListOptionID}
                  style={({ pressed }) => [styles.optionRow, pressed && styles.optionRowPressed]}
                  onPress={() => {
                    onChange(option.optionValue);
                    close();
                    onSelect?.();
                  }}
                >
                  <Text style={styles.optionText}>{option.displayText}</Text>
                </Pressable>
              ))
            ) : (
              <View style={[styles.optionRow]}>
                <Text style={styles.optionText}>{t('No results found.')}</Text>
              </View>
            )}
          </ScrollView>
        )}
      >
        {(isExpanded, chevronRotation) => (
          <>
            {selectedOption || isExpanded ? (
              <Text
                style={[
                  styles.floatingLabel,
                  isExpanded && styles.floatingLabelActive,
                  helperText && isEditable && styles.required,
                ]}
              >
                {label}
                {required ? <Text style={styles.required}>{'*'}</Text> : null}
              </Text>
            ) : null}
            <Text
              style={[styles.selectText, !selectedOption && styles.placeholderText, !isEditable && styles.disabledText]}
              numberOfLines={1}
            >
              {selectedOption ? selectedOption.displayText : label}
              {!selectedOption && required ? <Text style={styles.required}>{'*'}</Text> : null}
            </Text>
            <Animated.View style={{ transform: [{ rotate: chevronRotation }] }}>
              <MoreIcons
                name={isEditable ? 'chevron-down' : 'check'}
                size={24}
                color={isEditable ? Theme.colors.darkBlue[900] : Theme.colors.green[500]}
              />
            </Animated.View>
          </>
        )}
      </DropdownField>
    </View>
  );
};

const createStyles = (helperText: string, isEditable: boolean) =>
  StyleSheet.create({
    floatingLabel: {
      position: 'absolute',
      top: -10,
      left: 12,
      backgroundColor: Theme.colors.white,
      paddingHorizontal: 2,
      fontSize: Theme.fonts.fontSize.overline,
      color: Theme.colors.darkBlue[300],
      fontFamily: Theme.fonts.fontFamily.normal,
      zIndex: 1,
    },
    floatingLabelActive: {
      color: Theme.colors.purple[500],
    },
    required: {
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
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      paddingHorizontal: 8,
      borderRadius: 4,
    },
    optionRowPressed: {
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
