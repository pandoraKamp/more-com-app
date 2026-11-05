import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { validateCoupon } from '../../../api/nativeTicketing';
import type { Campaign } from '../../../types/ticketing';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import CustomField from '@components/fields/CustomField';
import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { TOAST_TYPES, TOAST_POSITIONS } from '@components/toasts/toastTypes';

import { Theme } from '@theme';

type Props = {
  eventId: string;
  lang: string;
  campaign: Campaign;
  onSuccess?: (coupon: string) => void;
};

export type CouponSheetRef = {
  show: () => void;
  hide: () => void;
};

const CouponSheet = forwardRef<CouponSheetRef, Props>(({ eventId, lang, campaign, onSuccess }, ref) => {
  const t = useT();
  const insets = useSafeAreaInsets();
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
    <BottomSheet ref={sheetRef} title={t('Discount code')}>
      <Text style={styles.prompt}>{campaign.promptMessage}</Text>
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
        placeholder={'Code'}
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
          />
        </>
      ) : null}
      <Spacer spacing={16} />
      <PrimaryButton
        primaryLabel={t('Save')}
        isDisabled={isSubmitDisabled}
        isLoading={loading}
        onPress={handleSubmit}
      />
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
