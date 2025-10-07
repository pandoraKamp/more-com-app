import React, { RefObject, useEffect, useState } from 'react';
import {
  NativeSyntheticEvent,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TextInputFocusEventData,
  TextInputProps,
  View,
} from 'react-native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { IconButton } from '@components/buttons';

export interface CustomFieldProps extends TextInputProps {
  inputRef?: RefObject<TextInput>;
  isDisabled?: boolean;
  status?: 'default' | 'warning' | 'error';
  label?: string;
  helperText?: string;
  minLength?: number;
  minLengthErrorMessage?: string;
  height?: number;
  multiline?: boolean;
}

const CustomField: React.FC<CustomFieldProps> = (props: CustomFieldProps) => {
  const {
    label,
    value,
    inputRef,
    status,
    helperText,
    placeholder,
    secureTextEntry,
    onFocus: propsOnFocus,
    onBlur: propsOnBlur,
    ...otherTextInputProps
  } = props;
  const [isFocused, setIsFocused] = useState(false);
  const [errorText, setErrorText] = useState(helperText);
  const [inputStatus, setInputStatus] = useState(status);
  const [isSecure, setIsSecure] = useState(secureTextEntry);
  const styles = createStyles(isFocused, errorText);

  const onFocus = (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
    setIsFocused(true);
    propsOnFocus && propsOnFocus(e);
  };

  const onBlur = (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
    setIsFocused(false);
    propsOnBlur && propsOnBlur(e);
  };

  const handlePressEye = () => {
    setIsSecure(!isSecure);
  };

  useEffect(() => {
    setErrorText(helperText);
  }, [helperText]);

  useEffect(() => {
    setInputStatus(status);
  }, [status]);

  return (
    <View style={styles.container}>
      {(label && (isFocused || value)) || errorText ? <Text style={styles.floatingLabel}>{label}</Text> : null}
      <View style={styles.inputContainer}>
        <TextInput
          {...otherTextInputProps}
          ref={inputRef}
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={Theme.colors.darkBlue[300]}
          cursorColor={Theme.colors.purple[500]}
          onBlur={onBlur}
          onFocus={onFocus}
          secureTextEntry={isSecure}
        />
        {secureTextEntry && value ? (
          <IconButton name={isSecure ? 'eyeOff' : 'eyeOn'} size={22} onPress={handlePressEye} />
        ) : null}
      </View>
      {errorText ? (
        <View>
          <Spacer spacing={8} />
          <Text style={styles.helper}>{errorText}</Text>
        </View>
      ) : null}
    </View>
  );
};

const createStyles = (isFocused: boolean, errorText: string) =>
  StyleSheet.create({
    container: {
      height: 48,
    },
    floatingLabel: {
      position: 'absolute',
      top: -10,
      left: 12,
      backgroundColor: Theme.colors.grey[300],
      paddingHorizontal: 2,
      fontSize: 12,
      color: isFocused
      ? Theme.colors.purple[500]
      : errorText
      ? Theme.colors.red[500]
      : Theme.colors.darkBlue[300],
      fontFamily: Theme.fonts.fontFamily.normal,
      zIndex: 1,
    },
    inputContainer: {
      height: 48,
      borderWidth: 1,
      borderColor: isFocused
        ? Theme.colors.purple[500]
        : errorText
        ? Theme.colors.red[500]
        : Theme.colors.darkBlue[300],
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Platform.OS === 'android' ? 2 : 12,
      paddingHorizontal: 12,
    },
    input: {
      flex: 1,
      color: Theme.colors.darkBlue[900],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body2,
      ...Platform.select({
        ios: {
          paddingTop: 0,
          paddingBottom: 0,
        },
      }),
    },
    helper: {
      color: Theme.colors.red[500],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.caption,
    },
  });

export default CustomField;
