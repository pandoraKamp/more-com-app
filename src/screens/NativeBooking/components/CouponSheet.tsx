import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { validateCoupon } from '../../../api/nativeTicketing';
import { useEventDetailsStore } from '@store';

import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import CustomField from '@components/fields/CustomField';
import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { TOAST_TYPES, TOAST_POSITIONS } from '@components/toasts/toastTypes';
import SecondaryButton from '@components/buttons/SecondaryButton';

import { Theme } from '@theme';
import type { Campaign } from '../../../types/ticketing';

type Props = {
  eventId: string;
  lang: string;
  campaign: Campaign;
  allZonesLocked: boolean;
  onSuccess?: (coupon: string) => void;
};

export type CouponSheetRef = {
  show: () => void;
  hide: () => void;
};

const CouponSheet = forwardRef<CouponSheetRef, Props>(({ allZonesLocked, eventId, lang, campaign, onSuccess }, ref) => {
  const t = useT();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dates = useEventDetailsStore((state) => state.dates);
  const sheetRef = useRef<BottomSheetRef>(null);
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useImperativeHandle(ref, () => ({
    show: () => {
      setCode('');
      setEmail('');
      setCodeError(null);
      sheetRef.current?.show();
    },
    hide: () => sheetRef.current?.hide(),
  }));

  const isSubmitDisabled = loading || !code.trim() || (campaign.needsEmailValidation && !email.trim());

  const handleSubmit = async () => {
    if (isSubmitDisabled) return;
    setLoading(true);
    setCodeError(null);
    try {
      const result = await validateCoupon(
        eventId,
        code.trim(),
        lang,
        campaign.needsEmailValidation ? email.trim() : undefined,
      );
      if (result.succeeded) {
        sheetRef.current?.hide();
        onSuccess?.(code.trim());
        Toast.show({
          type: TOAST_TYPES.SUCCESS,
          text1: t('Discount code applied successfully!'),
          position: TOAST_POSITIONS.TOP,
          topOffset: Platform.select({ ios: insets.top, android: insets.top }),
          visibilityTime: 3000,
        });
      } else {
        setCodeError(result.message || t('Invalid discount code. Please try again.'));
      }
    } catch {
      setCodeError(t('Something went wrong. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet ref={sheetRef} title={t('Discount code')} scrollable closable={false}>
      {allZonesLocked ? <Text style={styles.prompt}>{campaign.promptMessage}</Text> : null}
      <Spacer spacing={16} />
      <CustomField
        label={t('Discount code')}
        value={code}
        onChangeText={(v) => {
          setCode(v);
          if (codeError) setCodeError(null);
        }}
        status={codeError ? 'error' : 'default'}
        helperText={codeError ?? undefined}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder={t('Insert Discount Code')}
        InputComponent={BottomSheetTextInput}
      />
      {campaign.needsEmailValidation ? (
        <>
          <Spacer spacing={12} />
          <CustomField
            label={t('Email')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            InputComponent={BottomSheetTextInput}
          />
        </>
      ) : null}
      <Spacer spacing={24} />
      <PrimaryButton
        primaryLabel={t('Save')}
        isDisabled={isSubmitDisabled}
        isLoading={loading}
        onPress={handleSubmit}
      />
      {allZonesLocked ? (
        <>
          <Spacer spacing={12} />
          <SecondaryButton
            outline
            label={t(dates.length > 1 ? 'Go back to avalilable dates' : 'Go back to event')}
            onPress={() => navigation.goBack()}
          />
        </>
      ) : null}
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  prompt: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});

export default CouponSheet;
