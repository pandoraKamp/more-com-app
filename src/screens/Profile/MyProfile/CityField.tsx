import { Pressable, StyleSheet, Text } from 'react-native';
import { Control, Controller } from 'react-hook-form';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';

import Label from './Label';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { City, Country } from '@types';
import { PROFILE_ROUTES } from '../../../constants/routes';

type CityFieldProps = {
  control: Control<any>;
  selectedCity: City | null;
  setSelectedCity: (city: City) => void;
};

const CityField = (props: CityFieldProps) => {
  const { control, selectedCity, setSelectedCity } = props;
  const t = useT();
  const navigation = useNavigation();

  return (
    <Controller
      control={control}
      name={'city'}
      render={({ field: { onChange } }) => {
        const handlePress = () => {
          (navigation as any).navigate(PROFILE_ROUTES.CITIES_LIST, {
            selectedCity: selectedCity?.code,
            onSelectCity: (newCity: City) => {
              setSelectedCity(newCity);
              onChange(newCity.code);
            },
          });
        };

        return (
          <Label label={t('City')}>
            <Pressable onPress={handlePress} style={styles.pressable}>
              <Text style={styles.placeholder}>{selectedCity?.name || selectedCity?.code || ''}</Text>
              <MoreIcons name={'chevron-bold'} size={24} color={Theme.colors.darkBlue[900]} />
            </Pressable>
          </Label>
        );
      }}
    />
  );
};

export default CityField;

const styles = StyleSheet.create({
  pressable: { flexDirection: 'row', alignItems: 'center', flex: 1, justifyContent: 'flex-end' },
  placeholder: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});
