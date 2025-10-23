import { Pressable, StyleSheet, Text } from 'react-native';
import { Control, Controller } from 'react-hook-form';
import { useT } from '@transifex/react';

import Label from './Label';
import { MoreIcons } from '@components/icons';
import CountrySelectModal from './CountrySelectModal';

import { Theme } from '@theme';
import { Country } from '@types';

type CountryFieldProps = {
  control: Control<any>;
  isCountryVisible: boolean;
  setIsCountryVisible: (visible: boolean) => void;
  selectedCountry: Country | null;
  setSelectedCountry: (country: Country) => void;
};

const CountryField = (props: CountryFieldProps) => {
  const { control, isCountryVisible, setIsCountryVisible, selectedCountry, setSelectedCountry } = props;
  const t = useT();

  return (
    <Controller
      control={control}
      name={'locale'}
      render={({ field: { onChange } }) => {
        return (
          <>
            <Label label={t('Country')}>
              <Pressable onPress={() => setIsCountryVisible(true)} style={styles.pressable}>
                <Text style={styles.placeholder}>{t(selectedCountry?.name)}</Text>
                <MoreIcons name={'chevron-bold'} size={24} color={Theme.colors.darkBlue[900]} />
              </Pressable>
            </Label>
            <CountrySelectModal
              isVisible={isCountryVisible}
              hasAreaCodes={false}
              onClose={() => {
                setIsCountryVisible(false);
              }}
              selected={selectedCountry}
              setSelected={(newCountry) => {
                setSelectedCountry(newCountry);
                onChange(newCountry.countryCode);
              }}
            />
          </>
        );
      }}
    />
  );
};

export default CountryField;

const styles = StyleSheet.create({
  pressable: { flexDirection: 'row', alignItems: 'center', flex: 1, justifyContent: 'flex-end' },
  placeholder: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});
