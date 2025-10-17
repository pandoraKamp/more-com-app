import { useEffect, useMemo, useRef } from 'react';
import { NativeSyntheticEvent, StyleSheet, Text, TextInput, TextInputKeyPressEventData, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type PinInputProps = {
  otp: string;
  isError: boolean;
  setIsError: (isError: boolean) => void;
  setOtp: (otp: string) => void;
};

const PinInput = (props: PinInputProps) => {
  const t = useT();
  const { otp, isError, setIsError, setOtp } = props;
  const styles = useMemo(() => createStyles(isError), [isError]);

  useEffect(() => {
    if (isError) {
      inputRefs[0]?.current?.focus();
    }
  }, [isError]);

  const inputRefs = Array(6)
    .fill(null)
    .map(() => useRef<TextInput>(null));

  const handleChange = (text: string, index: number) => {
    console.log('handle change', text, 'index', index);

    // Strip all non-numeric characters
    const numericText = text.replace(/\D/g, '');

    // If nothing remains after stripping, reject the input completely
    if (!numericText) {
      // Force reset by setting the same value again to clear any invalid input
      setOtp((otp || ''));
      return;
    }

    // Handle multi-digit input (paste or autofill)
    if (numericText.length > 1) {
      const digits = numericText.slice(0, 6);
      if (digits.length === 6) {
        setOtp(digits);
        inputRefs[5].current?.focus();
        return;
      }
      // If less than 6 digits, fill what we have
      const newOtp = digits.padEnd(6, '').slice(0, 6);
      setOtp(newOtp);
      const lastFilledIndex = Math.min(digits.length - 1, 5);
      inputRefs[lastFilledIndex].current?.focus();
      return;
    }

    // Handle single digit input
    if (numericText.length === 1) {
      let newOtp = (otp || '').split('');
      newOtp[index] = numericText;
      setOtp(newOtp.join(''));
      if (index < 5) {
        inputRefs[index + 1].current?.focus();
      }
    }
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
    console.log('handle key press', e.nativeEvent.key, otp)

    const key = e.nativeEvent.key;

    // Allow backspace
    if (key === 'Backspace') {
      setIsError(false);
      let newOtp = (otp || '').split('');
      inputRefs[index - 1]?.current?.focus();
      if (newOtp[index]) {
        newOtp[index] = '';
      } else if (index > 0) {
        newOtp[index - 1] = '';
      }
      setOtp(newOtp.join(''));
      return;
    }

    // Block all non-numeric keys
    if (!/^\d$/.test(key)) {
      e.preventDefault();
      return;
    }

    setIsError(false);
  };

  return (
    <>
      <View style={styles.otpContainer}>
        {Array(6)
          .fill('')
          .map((_, index) => {
            // Ensure displayed value is always numeric
            const displayValue = otp[index] && /^\d$/.test(otp[index]) ? otp[index] : '';
            return (
              <TextInput
                key={index}
                ref={inputRefs[index]}
                style={styles.otpInput}
                keyboardType="numeric"
                maxLength={index === 0 ? 6 : 1}
                value={displayValue}
                onChangeText={(text) => handleChange(text, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                caretHidden={true}
                autoComplete={index === 0 ? "sms-otp" : "off"}
                textContentType={index === 0 ? "oneTimeCode" : "none"}
              />
            );
          })}
      </View>
      {isError ? (
        <>
          <Spacer spacing={16} />
          <Text style={styles.errorText}>{t('Please a valid code. Two more attempts left.')}</Text>
        </>
      ) : null}
    </>
  );
};

const createStyles = (isError: boolean) =>
  StyleSheet.create({
    otpContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      width: '100%',
    },
    otpInput: {
      width: 39,
      borderBottomWidth: 1,
      borderColor: isError ? Theme.colors.red[500] : Theme.colors.darkBlue[500],
      textAlign: 'center',
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.body1,
      paddingBottom: 9,
    },
    errorText: {
      color: Theme.colors.red[500],
      fontFamily: Theme.fonts.fontFamily.normal,
      fontSize: Theme.fonts.fontSize.caption,
    },
  });

export default PinInput;
