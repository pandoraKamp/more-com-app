import { useState } from 'react';
import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useReservationStore } from '@store';

import CustomField from '@components/fields/CustomField';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import DropdownField from '@components/fields/DropdownField';
import SearchBox from '@screens/Search/SearchBox';

import { Theme } from '@theme';
import { CountryCode, ReservationFormValues } from '../../types/reservation';

const GuestContactForm = ({ onDropdownOpen }: { onDropdownOpen?: (y: number) => void }) => {
  const t = useT();
  const setShouldUpdateUserMobile = useReservationStore((state) => state.setShouldUpdateUserMobile);
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const [countrySearch, setCountrySearch] = useState('');
  const { control } = useFormContext<ReservationFormValues>();
  const { field } = useController<ReservationFormValues>({ name: 'phonenumber', control, rules: { required: true } });
  const { field: countryCodeField } = useController<ReservationFormValues>({
    name: 'countryCode',
    control,
    rules: { required: true },
  });
  const { field: firstNameField } = useController<ReservationFormValues>({
    name: 'firstName',
    control,
    rules: { required: true },
  });
  const { field: lastNameField } = useController<ReservationFormValues>({
    name: 'lastName',
    control,
    rules: { required: true },
  });
  const { field: emailAddressField } = useController<ReservationFormValues>({
    name: 'email',
    control,
    rules: { required: true },
  });

  const filteredCodes = countryCodes.filter(
    (c) => c.name.toLowerCase().includes(countrySearch.toLowerCase()) || c.prefix.includes(countrySearch),
  );

  const selectedCountry = countryCodeField.value as unknown as CountryCode;

  const handleOnSelectCountryCode = (item: CountryCode, close: () => void) => () => {
    countryCodeField.onChange(item);
    close();
  };

  const CountryCodeList = ({ close }: { close: () => void }) => {
    return (
      <>
        <SearchBox
          hasBackButton={false}
          showldFocusOnMount={false}
          searchPhrase={countrySearch}
          setSearchPhrase={setCountrySearch}
        />
        <Spacer spacing={8} />
        <ScrollView>
          {filteredCodes.map((item, index) => (
            <View key={item.code}>
              {index > 0 && <Spacer spacing={8} />}
              <Pressable
                onPress={handleOnSelectCountryCode(item, close)}
                style={({ pressed }) => [styles.listItemContainer, pressed ? styles.pressedContainer : {}]}
              >
                <Image source={{ uri: item.imageUrl }} style={styles.countryImage} />
                <Spacer spacing={8} horizontal />
                <Text style={styles.label}>{`+${item.prefix}`}</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      </>
    );
  };
  
  return (
    <View style={styles.container}>
      <Spacer spacing={24} />
      <Text style={styles.title}>{t('Contact information')}</Text>
      <Spacer spacing={16} />
      <CustomField
        label={t('First Name')}
        placeholder={t('First Name')}
        value={firstNameField.value}
        onChangeText={firstNameField.onChange}
        onBlur={firstNameField.onBlur}
        isDisabled={false}
      />
      <Spacer spacing={16} />
      <CustomField
        label={t('Last Name')}
        placeholder={t('Last Name')}
        value={lastNameField.value}
        onChangeText={lastNameField.onChange}
        onBlur={lastNameField.onBlur}
        isDisabled={false}
      />
      <Spacer spacing={16} />
      <CustomField
        label={t('Email')}
        placeholder={t('Email')}
        value={emailAddressField.value}
        onChangeText={emailAddressField.onChange}
        onBlur={emailAddressField.onBlur}
        isDisabled={false}
      />
      <Spacer spacing={16} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <DropdownField onDropdownOpen={onDropdownOpen} expandedComponent={(close) => <CountryCodeList close={close} />}>
          {(_isExpanded, chevronRotation) => (
            <>
              <Image
                source={{ uri: selectedCountry?.imageUrl ?? 'https://flagcdn.com/w20/gr.png' }}
                style={styles.countryImage}
              />
              <Spacer spacing={16} horizontal />
              <Animated.View style={{ transform: [{ rotate: chevronRotation }] }}>
                <MoreIcons name="chevron-down" size={24} />
              </Animated.View>
            </>
          )}
        </DropdownField>
        <Spacer spacing={16} horizontal />
        <CustomField
          style={{ flex: 1 }}
          label={t('Mobile number')}
          value={field.value}
          onChangeText={field.onChange}
          prefix={`+${selectedCountry?.prefix ?? '30'}`}
          placeholder={t('Mobile number')}
          onBlur={() => {
            field.onBlur();
            if (field.value.length > 2) {
              setShouldUpdateUserMobile(true);
            }
          }}
          isDisabled={false}
          keyboardType="phone-pad"
        />
      </View>
      <Spacer spacing={16} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    zIndex: 1,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    lineHeight: Theme.fonts.fontSize.body1,
  },
  listItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingRight: 8,
    borderRadius: 4,
  },
  countryImage: { width: 18, height: 18, borderRadius: 9, overflow: 'hidden' },
  pressedContainer: { backgroundColor: Theme.colors.purple[50] },
});

export default GuestContactForm;
