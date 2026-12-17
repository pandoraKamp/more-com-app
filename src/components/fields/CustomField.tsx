import React, { RefObject, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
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
import { IconButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

export interface CustomFieldProps extends TextInputProps {
  inputRef?: RefObject<TextInput | null>;
  isDisabled?: boolean;
  required?: boolean;
  status?: 'default' | 'warning' | 'error';
  label?: string;
  helperText?: string;
  minLength?: number;
  minLengthErrorMessage?: string;
  height?: number;
  multiline?: boolean;
  isDonationField?: boolean;
  prefix?: string;
  backgroundColor?: string;
  /** Override the TextInput component, e.g. BottomSheetTextInput from @gorhom/bottom-sheet */
  InputComponent?: React.ComponentType<TextInputProps & { ref?: any }>;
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
    isDisabled,
    isDonationField = false,
    prefix,
    style,
    height,
    backgroundColor = Theme.colors.white,
    InputComponent = TextInput,
    ...otherTextInputProps
  } = props;
  const [isFocused, setIsFocused] = useState(false);
  const [errorText, setErrorText] = useState(helperText);
  const [inputStatus, setInputStatus] = useState(status);
  const [isSecure, setIsSecure] = useState(secureTextEntry);
  const internalRef = useRef<TextInput>(null);
  const resolvedRef = (inputRef ?? internalRef) as RefObject<TextInput>;
  const styles = createStyles(isFocused, errorText, isDisabled, height, backgroundColor);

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
    const sub = Keyboard.addListener('keyboardDidHide', () => {
      setIsFocused(false);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    setErrorText(helperText);
  }, [helperText]);

  useEffect(() => {
    setInputStatus(status);
  }, [status]);

  return (
    <View style={[styles.container, style]}>
      {isFocused || value || isDisabled || (errorText && value) ? (
        <Text style={[styles.floatingLabel, {}]}>
          {label}
          <Text style={[styles.floatingLabel, styles.placeholderStar]}>{props.required ? '*' : ''}</Text>
        </Text>
      ) : null}
      <View style={styles.inputContainer}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <View style={{ flex: 1 }}>
          <InputComponent
            {...otherTextInputProps}
            autoComplete='off'
            autoCapitalize='off'
            autoCorrect={false}
            ref={resolvedRef}
            value={value}
            style={styles.input}
            cursorColor={Theme.colors.purple[500]}
            onBlur={onBlur}
            onFocus={onFocus}
            secureTextEntry={isSecure}
            editable={!isDisabled}
            selectionColor={Theme.colors.purple[500]}
            selection={Platform.OS === 'android' && !isFocused ? { start: 0, end: 0 } : undefined}
          />
          {!value && !isFocused ? (
            <View style={[StyleSheet.absoluteFillObject, { justifyContent: 'center' }]} pointerEvents="none">
              <Text style={styles.placeholder} numberOfLines={1}>
                {placeholder}
                {props.required ? <Text style={styles.placeholderStar}>{'*'}</Text> : null}
              </Text>
            </View>
          ) : null}
        </View>
        {secureTextEntry ? (
          <IconButton name={isSecure ? 'eyeOff' : 'eyeOn'} size={24} onPress={handlePressEye} />
        ) : null}
        {isDisabled && value &&!isDonationField ? <MoreIcons name="check" size={24} color={Theme.colors.green[500]} /> : null}
      </View>
      {errorText && !isDisabled ? (
        <View>
          <Spacer spacing={4} />
          <Text style={styles.helper}>{errorText}</Text>
        </View>
      ) : null}
    </View>
  );
};

const createStyles = (
  isFocused: boolean,
  errorText: string,
  isDisabled: boolean | undefined,
  height: number | undefined,
  backgroundColor: string
) =>
  StyleSheet.create({
    container: {
      minHeight: height ?? 48,
    },
    floatingLabel: {
      position: 'absolute',
      top: -10,
      left: Platform.OS === 'ios' ? 10 : 12,
      backgroundColor: backgroundColor,
      paddingHorizontal: 2,
      fontSize: 12,
      color:
        errorText && !isDisabled
          ? Theme.colors.red[500]
          : isFocused
          ? Theme.colors.purple[500]
          : Theme.colors.darkBlue[300],
      fontFamily: Theme.fonts.fontFamily.normal,
      zIndex: 1,
    },
    inputContainer: {
      height: height ?? 48,
      borderWidth: 1,
      borderColor:
        errorText && !isDisabled
          ? Theme.colors.red[500]
          : isFocused
          ? Theme.colors.purple[500]
          : isDisabled
          ? Theme.colors.grey[600]
          : Theme.colors.darkBlue[300],
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      backgroundColor: isDisabled ? Theme.colors.grey[200] : backgroundColor,
    },
    prefix: {
      color: Theme.colors.darkBlue[900],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body2,
      marginRight: 4,
    },
    input: {
      flex: 1,
      color: isDisabled ? Theme.colors.darkBlue[300] : Theme.colors.darkBlue[900],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body2,
      paddingTop: 0,
      paddingBottom: 0,
    },
    helper: {
      color: Theme.colors.red[500],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.overline,
    },
    placeholder: {
      color: errorText ? Theme.colors.red[500] : Theme.colors.darkBlue[300],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body2,
    },
    placeholderStar: {
      color: Theme.colors.red[500],
    },
  });

export default CustomField;
