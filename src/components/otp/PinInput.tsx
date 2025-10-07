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
    .fill()
    .map(() => useRef(null));

  const handleChange = (text: string, index: number) => {
    console.log(text);
    if (!/^\d?$/.test(text)) return;
    if (text.length === 6) {
      setOtp(text);
      return;
    }
    let newOtp = (otp || '').split('');
    newOtp[index] = text;
    newOtp = newOtp.join('');
    setOtp(newOtp);
    if (text && index < 5) {
      inputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
    setIsError(false);
    let newOtp = (otp || '').split('');
    if (e.nativeEvent.key === 'Backspace') {
      inputRefs[index - 1]?.current?.focus();
      if (newOtp[index]) {
        newOtp[index] = '';
      } else if (index > 0) {
        newOtp[index - 1] = '';
      }
    } else {
      if (index < 5) {
        inputRefs[index + 1].current?.focus();
        newOtp[index + 1] = e.nativeEvent.key;
      }
    }
    setOtp(newOtp.join(''));
  };

  return (
    <>
      <View style={styles.otpContainer}>
        {Array(6)
          .fill('')
          .map((_, index) => (
            <TextInput
              key={index}
              ref={inputRefs[index]}
              style={styles.otpInput}
              keyboardType="numeric"
              maxLength={1}
              value={otp[index]}
              onChangeText={(text) => handleChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              caretHidden={true}
              autoComplete="sms-otp"
            />
          ))}
      </View>
      {isError ? (
        <>
          <Spacer spacing={16} />
          <Text style={styles.errorText}>{t('Please enter a valid code.')}</Text>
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
