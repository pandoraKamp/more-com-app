import React, { useEffect, useMemo, useState } from 'react';
import { Image, Linking, StyleSheet, Text, Pressable, View, useWindowDimensions } from 'react-native';
import RenderHTML, { GenericPressableProps } from 'react-native-render-html';
import { useT } from '@transifex/react';

import { useReservationStore } from '@store';
import { isDonationActive, getDonationAmountBounds, computeDonationDefaultAmount } from '../../utils/donationUtils';

import Spacer from '@components/Spacer';
import CustomField from '@components/fields/CustomField';

import { Theme } from '@theme';

const ReservationDonations = () => {
  const { width } = useWindowDimensions();
  const t = useT();
  const donationCampaign = useReservationStore((state) => state.reservationData?.donationCampaign);
  const tickets = useReservationStore((state) => state.tickets);
  const currency = useReservationStore((state) => state.currency);
  const donationAmount = useReservationStore((state) => state.donationAmount);
  const setDonationAmount = useReservationStore((state) => state.setDonationAmount);
  const [editingValue, setEditingValue] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const [errorText, setErrorText] = useState('');
  const donationActive = isDonationActive(donationCampaign);
  const stepAmount = donationCampaign?.stepAmount ?? 1;
  const { min: minAmount, max: maxAmount } = useMemo(
    () => (donationCampaign ? getDonationAmountBounds(donationCampaign, tickets) : { min: 0, max: Infinity }),
    [donationCampaign, tickets],
  );
  const ticketsTotal = useMemo(() => tickets.reduce((sum, ticket) => sum + (ticket.price ?? 0), 0), [tickets]);
  const defaultAmount = useMemo(
    () => (donationCampaign ? computeDonationDefaultAmount(donationCampaign, tickets, ticketsTotal) : 0),
    [donationCampaign, tickets, ticketsTotal],
  );

  useEffect(() => {
    setDonationAmount(defaultAmount ?? 0);
  }, [defaultAmount]);

  if (!donationActive || !donationCampaign) return null;

  const currencySymbol = donationCampaign.currencySymbol ?? currency;
  const disabled = minAmount > 0 && minAmount === maxAmount;
  const amountFromStore = donationAmount ?? 0;
  const formatValue = (amount: number) => (amount >= 0 ? `${amount.toFixed(2)}${currencySymbol}` : '');
  const stripCurrency = (v: string) => (v ?? '').replace(currencySymbol, '').replace(/\s/g, '').replace(',', '.');

  const toNumber = (v: string) => {
    const n = parseFloat(stripCurrency(v));
    return Number.isFinite(n) ? n : 0;
  };
  const fieldValue = editingValue !== null ? editingValue : formatValue(amountFromStore);
  const disabledPlus = toNumber(fieldValue) >= parseFloat(maxAmount.toFixed(2));
  const disabledMinus = toNumber(fieldValue) <= parseFloat(minAmount.toFixed(2));

  const validateAndSetError = (amount: number) => {
    if (amount < minAmount || amount > maxAmount) {
      setErrorText(
        `${t('Donation amount must be between ')}${formatValue(minAmount)}${t(' and ')}${formatValue(maxAmount)}`,
      );
    } else {
      setErrorText('');
    }
  };

  const handleIncrement = () => {
    const amount = amountFromStore + stepAmount;
    setDonationAmount(amount);
    setEditingValue(null);
    validateAndSetError(amount);
  };

  const handleDecrement = () => {
    const amount = amountFromStore - stepAmount < minAmount ? minAmount : amountFromStore - stepAmount;
    setDonationAmount(amount);
    setEditingValue(null);
    validateAndSetError(amount);
  };

  const handleInputChange = (text: string) => {
    const cleaned = text.replace(currencySymbol, '').replace(/\s/g, '');
    if (cleaned === '') {
      setEditingValue('');
      setErrorText('');
      return;
    }
    if (/^\d*([.,]\d{0,2})?$/.test(cleaned)) {
      setEditingValue(cleaned);
    }
  };

  const handleBlur = () => {
    if (editingValue === null) return;
    const parsed = editingValue.trim() === '' ? 0 : toNumber(editingValue);
    setDonationAmount(parsed);
    setEditingValue(null);
    if (parsed < minAmount || parsed > maxAmount) {
      setErrorText(
        `${t('Donation amount must be between ')}${formatValue(minAmount)}${t(' and ')}${formatValue(maxAmount)}`,
      );
    } else {
      setErrorText('');
    }
  };

  const showImage = !!donationCampaign.donationImageUrl && !imgError;

  return (
    <View style={styles.container}>
      <Spacer spacing={24} />
      <Text style={styles.sectionTitle}>{t('Additional Items')}</Text>
      <Spacer spacing={16} />
      <View style={styles.card}>
        {showImage ? (
          <Image
            source={{ uri: donationCampaign.donationImageUrl }}
            style={styles.image}
            onError={() => setImgError(true)}
            resizeMode="contain"
          />
        ) : null}
        <Spacer spacing={12} />
        <View style={styles.content}>
          <View style={styles.textBlock}>
            <Text style={styles.title}>{donationCampaign.title}</Text>
            {!!donationCampaign.description ? (
              <RenderHTML
                contentWidth={width}
                source={{ html: donationCampaign.description }}
                baseStyle={{
                  color: Theme.colors.darkBlue[900],
                  fontFamily: Theme.fonts.fontFamily.normal,
                  fontSize: Theme.fonts.fontSize.body2,
                }}
                tagsStyles={{
                  p: { margin: 0, padding: 0 },
                  body: { margin: 0, padding: 0 },
                  a: { color: Theme.colors.purple[500] },
                }}
                defaultTextProps={{ suppressHighlighting: true }}
                GenericPressable={({ onPress, style, children }: React.PropsWithChildren<GenericPressableProps>) => (
                  <Pressable onPress={onPress} style={style}>
                    {children}
                  </Pressable>
                )}
                renderersProps={{
                  a: {
                    onPress: (_: unknown, href: string, htmlAttribs: Record<string, string>) =>
                      Linking.openURL(htmlAttribs?.href ?? href),
                  },
                }}
                systemFonts={[Theme.fonts.fontFamily.normal, Theme.fonts.fontFamily.semibold]}
              />
            ) : null}
          </View>
        </View>
        <Spacer spacing={20} />
        <View style={styles.fieldRow}>
          <CustomField
            style={{ flex: 1 }}
            height={40}
            label={t(donationCampaign?.donationAmountLabel ?? 'Donation Amount')}
            placeholder={t('Donation Amount')}
            value={fieldValue}
            onChangeText={handleInputChange}
            onBlur={handleBlur}
            keyboardType="decimal-pad"
            editable={!disabled}
            helperText={errorText}
            isDisabled={disabled}
            isDonationField={true}
          />
          <Spacer spacing={20} horizontal />
          <Pressable
            style={({ pressed }) => [
              styles.stepButton,
              pressed && styles.pressedStepButton,
              (disabled || amountFromStore <= 0) && styles.stepButtonDisabled,
            ]}
            onPress={handleDecrement}
            disabled={disabledMinus || amountFromStore <= 0}
          >
            <Text style={[styles.stepButtonText, (disabled || amountFromStore <= 0) && styles.stepButtonTextDisabled]}>
              {'\u2212'}
            </Text>
          </Pressable>
          <Spacer spacing={16} horizontal />
          <Pressable
            style={({ pressed }) => [
              styles.stepButton,
              pressed && styles.pressedStepButton,
              disabledPlus && styles.stepButtonDisabled,
            ]}
            onPress={handleIncrement}
            disabled={disabledPlus}
          >
            <Text style={[styles.stepButtonText, disabledPlus && styles.stepButtonTextDisabled]}>+</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

export default ReservationDonations;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  sectionTitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  card: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 12,
  },
  content: {
    flexDirection: 'row',
    gap: 12,
  },
  image: {
    width: 68,
    height: 68,
    borderRadius: 8,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
  fieldRow: {
    flexDirection: 'row',
  },
  inputWrapper: {
    flex: 1,
    borderWidth: 1,
    borderColor: Theme.colors.purple[500],
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 48,
    justifyContent: 'center',
  },
  inputWrapperDisabled: {
    borderColor: Theme.colors.grey[600],
  },
  inputLabel: {
    color: Theme.colors.grey[800],
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  input: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    padding: 0,
  },
  inputDisabled: {
    color: Theme.colors.grey[700],
  },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.darkBlue[300],
    backgroundColor: Theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedStepButton: {
    backgroundColor: Theme.colors.grey[300],
  },
  stepButtonDisabled: {
    borderColor: Theme.colors.grey[600],
  },
  stepButtonText: {
    fontSize: 20,
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    lineHeight: 24,
    includeFontPadding: false,
  },
  stepButtonTextDisabled: {
    color: Theme.colors.grey[600],
  },
});
