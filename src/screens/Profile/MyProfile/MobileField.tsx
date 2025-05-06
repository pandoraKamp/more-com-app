import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Control, Controller, UseFormTrigger } from 'react-hook-form';
import { useT } from '@transifex/react';

import Label from './Label';
import Spacer from '@components/Spacer';
import CountrySelectModal from './CountrySelectModal';

import { Theme } from '@theme';
import { Country } from '@types';

type MobileFieldProps = {
  control: Control<any>;
  isVisible: boolean;
  setIsVisible: (visible: boolean) => void;
  selectedPrefix: Country | null;
  setSelectedPrefix: (prefix: Country) => void;
  trigger: UseFormTrigger<FormData>;
};

const MobileField: React.FC<MobileFieldProps> = ({
  control,
  isVisible,
  setIsVisible,
  selectedPrefix,
  setSelectedPrefix,
  trigger,
}) => {
  const t = useT();

  return (
    <Controller
      control={control}
      name="phonenumber"
      rules={{
        validate: (value) => {
          if (value.length === 3 || (value.length >= 8 && value.length <= 18)) {
            return true;
          }
          return false;
        },
      }}
      render={({ field: { value, onChange } }) => {
        const [prefix, number] = value ? value.split(' ') : ['', ''];

        return (
          <>
            <Label label={t('Mobile')}>
              <View style={styles.container}>
                {value ? (
                  <>
                    <Pressable
                      onPress={() => {
                        setIsVisible(true);
                      }}
                    >
                      <Text style={styles.placeholder}>{`+${selectedPrefix?.dialCode || prefix}`}</Text>
                    </Pressable>
                    <Spacer spacing={4} horizontal />
                    <TextInput
                      value={number}
                      onChangeText={(text) => {
                        onChange(`${selectedPrefix?.dialCode || prefix} ${text}`);
                      }}
                      placeholder={t('Mobile number')}
                      keyboardType="phone-pad"
                      style={styles.placeholder}
                      placeholderTextColor={Theme.colors.darkBlue[100]}
                      cursorColor={Theme.colors.purple[500]}
                      selectionColor={Theme.colors.purple[300]}
                      onBlur={() => trigger('phonenumber')}
                    />
                  </>
                ) : (
                  <Pressable
                    onPress={() => {
                      setIsVisible(true);
                    }}
                  >
                    <Text style={[styles.placeholder, { color: Theme.colors.darkBlue[100] }]}>Mobile number</Text>
                  </Pressable>
                )}
              </View>
            </Label>
            <CountrySelectModal
              isVisible={isVisible}
              hasAreaCodes={true}
              onClose={() => {
                setIsVisible(false);
              }}
              selected={selectedPrefix}
              setSelected={(newPrefix) => {
                setSelectedPrefix(newPrefix);
                onChange(`${newPrefix.dialCode} ${number}`);
              }}
            />
          </>
        );
      }}
    />
  );
};

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  placeholder: {
    fontSize: Theme.fonts.fontSize.body2,
    fontWeight: Theme.fonts.fontWeight.regular,
    maxWidth: 120,
    color: Theme.colors.darkBlue[900],
  },
});

export default MobileField;
