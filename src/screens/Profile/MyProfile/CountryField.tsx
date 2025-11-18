import { Pressable, StyleSheet, Text } from 'react-native';
import { Control, Controller } from 'react-hook-form';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';

import Label from './Label';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { Country } from '@types';
import { PROFILE_ROUTES } from '../../../constants/routes';

type CountryFieldProps = {
  control: Control<any>;
  selectedCountry: Country | null;
  setSelectedCountry: (country: Country) => void;
};

const CountryField = (props: CountryFieldProps) => {
  const { control, selectedCountry, setSelectedCountry } = props;
  const t = useT();
  const navigation = useNavigation();

  return (
    <Controller
      control={control}
      name={'locale'}
      render={({ field: { onChange } }) => {
        const handlePress = () => {
          navigation.navigate(PROFILE_ROUTES.COUNTRIES_LIST, {
            hasAreaCodes: false,
            selected: selectedCountry,
            onSelectCountry: (newCountry: Country) => {
              setSelectedCountry(newCountry);
              onChange(newCountry.countryCode);
            },
          });
        };

        return (
          <Label label={t('Country')}>
            <Pressable onPress={handlePress} style={styles.pressable}>
              <Text style={styles.placeholder}>{t(selectedCountry?.name)}</Text>
              <MoreIcons name={'chevron-bold'} size={24} color={Theme.colors.darkBlue[900]} />
            </Pressable>
          </Label>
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
