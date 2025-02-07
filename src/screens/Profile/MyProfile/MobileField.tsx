import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Label from './Label';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import FormField from './FormField';
import CountrySelectModal from './CountrySelectModal';
import { Control, Controller, useForm } from 'react-hook-form';
import { Country } from '@types';

type MobileFieldProps = {
  control: Control<any>;
  isVisible: boolean;
  setIsVisible: (visible: boolean) => void;
  selectedPrefix: Country | null;
  setSelectedPrefix: (prefix: Country) => void;
};

const MobileField: React.FC<MobileFieldProps> = ({
  control,
  isVisible,
  setIsVisible,
  selectedPrefix,
  setSelectedPrefix,
}) => {
  return (
    <Controller
      control={control}
      name="phonenumber"
      render={({ field: { value, onChange } }) => {
        const [prefix, number] = value ? value.split(' ') : ['', ''];

        return (
          <>
            <Label label="Mobile">
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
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
                      placeholder="Mobile number"
                      keyboardType='phone-pad'
                      style={styles.placeholder}
                      placeholderTextColor={Theme.colors.darkBlue[100]}
                      cursorColor={Theme.colors.purple[500]}
                      selectionColor={Theme.colors.purple[300]}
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
  placeholder: {
    fontSize: 16,
    fontWeight: Theme.fonts.fontWeight.regular,
    maxWidth: 100,
    color: Theme.colors.darkBlue[900]
  },
});

export default MobileField;
