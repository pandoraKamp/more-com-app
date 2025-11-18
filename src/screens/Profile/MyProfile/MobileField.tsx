import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Control, Controller, UseFormTrigger } from 'react-hook-form';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';

import Label from './Label';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { Country } from '@types';
import { PROFILE_ROUTES } from '../../../constants/routes';

type MobileFieldProps = {
  control: Control<any>;
  selectedPrefix: Country | null;
  setSelectedPrefix: (prefix: Country) => void;
  trigger: UseFormTrigger<FormData>;
};

const MobileField: React.FC<MobileFieldProps> = ({
  control,
  selectedPrefix,
  setSelectedPrefix,
  trigger,
}) => {
  const t = useT();
  const navigation = useNavigation();

  return (
    <Controller
      control={control}
      name="phonenumber"
      rules={{
        validate: (value) => {
          // Allow empty/undefined phone numbers (optional field)
          if (!value) {
            return true;
          }
          const trimmedValue = value.trim();
          if (trimmedValue.length === 0) {
            return true;
          }

          // Check if it's just a dial code without a number (e.g., "30 ", "30", "1 ")
          // Split by space and check if there's no actual phone number after the dial code
          const parts = value.split(' ');

          // If there's no space, it's just the dial code alone (e.g., "30")
          // If there's a space but nothing after it, it's also just the dial code (e.g., "30 ")
          const hasNumber = parts.length > 1 && parts[1]?.trim().length > 0;

          if (!hasNumber) {
            // Only dial code, no actual phone number - treat as empty
            return true;
          }

          // Validate length only if value exists and has actual phone number
          if (value.length >= 8 && value.length <= 18) {
            return true;
          }
          return false;
        },
      }}
      render={({ field: { value, onChange } }) => {
        const [prefix, number] = value ? value.split(' ') : ['', ''];

        const handlePrefixPress = () => {
          navigation.navigate(PROFILE_ROUTES.COUNTRIES_LIST, {
            hasAreaCodes: true,
            selected: selectedPrefix,
            onSelectCountry: (newPrefix: Country) => {
              setSelectedPrefix(newPrefix);
              onChange(`${newPrefix.dialCode} ${number}`);
            },
          });
        };

        return (
          <Label label={t('Mobile')}>
            <View style={styles.container}>
              {value ? (
                <>
                  <Pressable onPress={handlePrefixPress}>
                    <Text style={styles.placeholder}>{`+${selectedPrefix?.dialCode || prefix}`}</Text>
                  </Pressable>
                  <Spacer spacing={4} horizontal />
                  <TextInput
                    value={number}
                    onChangeText={(text) => {
                      onChange(`${selectedPrefix?.dialCode || prefix} ${text}`);
                    }}
                    placeholder={t('Mobile')}
                    keyboardType="phone-pad"
                    style={styles.placeholder}
                    placeholderTextColor={Theme.colors.darkBlue[100]}
                    cursorColor={Theme.colors.purple[500]}
                    selectionColor={Theme.colors.purple[300]}
                    onBlur={() => trigger('phonenumber')}
                  />
                </>
              ) : (
                <Pressable onPress={handlePrefixPress}>
                  <Text style={[styles.placeholder, { color: Theme.colors.darkBlue[100] }]}>Mobile number</Text>
                </Pressable>
              )}
            </View>
          </Label>
        );
      }}
    />
  );
};

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  placeholder: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    maxWidth: 120,
    color: Theme.colors.darkBlue[900],
  },
});

export default MobileField;
