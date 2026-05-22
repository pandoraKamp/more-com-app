import { useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { SvgUri } from 'react-native-svg';
import { useController, useFormContext } from 'react-hook-form';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useReservationStore } from '@store';

import CustomField from '@components/fields/CustomField';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import DropdownField from '@components/fields/DropdownField';
import SearchBox from '@screens/Search/SearchBox';

import { Theme } from '@theme';
import { CountryCode, ReservationFormValues } from '../../types/reservation';

interface GuestContactFormProps {
  onDropdownOpen?: (y: number) => void;
}

const GuestContactForm = ({ onDropdownOpen }: GuestContactFormProps) => {
  const t = useT();
  const setShouldUpdateUserMobile = useReservationStore((state) => state.setShouldUpdateUserMobile);
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const [isDropdownFocused, setDropdownFocused] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const containerRef = useRef<View>(null);
  const { control } = useFormContext<ReservationFormValues>();
  const { field } = useController<ReservationFormValues>({
    name: 'phonenumber',
    control,
    rules: { required: true },
  });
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

  const HeaderComponent = () => {
    return (
      <>
        <SearchBox
          hasBackButton={false}
          showldFocusOnMount={false}
          searchPhrase={countrySearch}
          setSearchPhrase={setCountrySearch}
        />
        <Spacer spacing={8} />
      </>
    );
  };

  const handleCountryCodePress = ({ item }: { item: CountryCode }) => {
    setDropdownFocused(false);
    setCountrySearch('');
    onDropdownOpen?.(0);
    countryCodeField.onChange(item);
  };

  const renderItem = ({ item }: { item: CountryCode }) => (
    <View style={styles.listItemContainer}>
      <SvgUri
        width={18}
        height={18}
        uri={`https://cdn.viva.gr/app/images/icons/flags/${item.code}.svg`}
        style={styles.countryImage}
      />
      <Spacer spacing={8} horizontal />
      <Pressable
        onPress={() => handleCountryCodePress({ item })}
        style={({ pressed }) => [
          styles.countryCodeContainer,
          pressed ? styles.pressedContainer : {},
        ]}
      >
        <Text style={styles.label}>{`+${item.prefix}`}</Text>
      </Pressable>
    </View>
  );

  const renderSeparator = () => <Spacer spacing={8} />;

  return (
    <View ref={containerRef} style={styles.container}>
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
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <DropdownField
            isExpanded={isDropdownFocused}
            onPress={() => {
              const opening = !isDropdownFocused;
              setDropdownFocused((prev) => !prev);
              if (opening) {
                containerRef.current?.measure((_x, _y, _w, _h, _px, py) => {
                  onDropdownOpen?.(py);
                });
              }
            }}
          >
            <SvgUri
              width={18}
              height={18}
              uri={`https://cdn.viva.gr/app/images/icons/flags/${countryCodeField?.value?.code ?? 'GR'}.svg`}
              style={{ borderRadius: 30, overflow: 'hidden' }}
            />
            <Spacer spacing={16} horizontal />
            <MoreIcons name={isDropdownFocused ? 'chevron-up' : 'chevron-down'} size={24} />
          </DropdownField>
          <Spacer spacing={16} horizontal />
          <CustomField
            style={{ flex: 1 }}
            label={t('Mobile number')}
            value={field.value}
            onChangeText={field.onChange}
            prefix={`+${countryCodeField?.value?.prefix ?? '30'}`}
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
        {isDropdownFocused ? (
          <View style={styles.dropdownContainer}>
            <FlatList
              data={filteredCodes}
              ListHeaderComponent={HeaderComponent}
              renderItem={renderItem}
              ItemSeparatorComponent={renderSeparator}
            />
          </View>
        ) : null}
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
  dropdownContainer: {
    position: 'absolute',
    top: 52,
    left: 0,
    zIndex: 100,
    padding: 12,
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: Theme.colors.white,
    width: 170,
    maxHeight: 290,
  },
  listItemContainer: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, paddingRight: 8 },
  countryImage: { borderRadius: 30, overflow: 'hidden' },
  countryCodeContainer: { paddingLeft: 8, borderRadius: 4, flex: 1, paddingVertical: 4, justifyContent: 'center' },
  pressedContainer: { backgroundColor: Theme.colors.purple[50] }
});

export default GuestContactForm;
