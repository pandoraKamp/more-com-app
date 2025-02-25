import { Theme } from '@theme';
import { useRef } from 'react';
import { NativeSyntheticEvent, StyleSheet, TextInput, TextInputKeyPressEventData } from 'react-native';

type PinInputProps = {
  otp: string;
  setOtp: (otp: string) => void;
};

const PinInput = (props: PinInputProps) => {
  const { otp, setOtp } = props;
  const inputRefs = Array(6)
    .fill()
    .map(() => useRef(null));

  const handleChange = (text: string, index: number) => {
    if (!/^\d?$/.test(text)) return;
    let newOtp = otp.split('');
    newOtp[index] = text;
    newOtp = newOtp.join('');
    setOtp(newOtp);
    if (text && index < 5) {
      inputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
    let newOtp = otp.split('');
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
          />
        ))}
    </>
  );
};

const styles = StyleSheet.create({
  otpInput: {
    width: 39,
    borderBottomWidth: 1,
    borderColor: Theme.colors.darkBlue[500],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.h6,
  },
});

export default PinInput;
