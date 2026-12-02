import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetFooter,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
  type BottomSheetFooterProps,
} from '@gorhom/bottom-sheet';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import { listenToKeyboardEvents } from 'react-native-keyboard-aware-scroll-view';
import { FormProvider, useFormContext, useWatch } from 'react-hook-form';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { useSheetBottomInset } from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';
import AnimatedSpinner from '@components/spinners/AnimatedSpinner';
import TicketFormField from '../../Reservation/TicketFormField';
import { CERT_NUMBER_MAP } from '../../Reservation/nationalityCertOrder';
import type { TicketPersonFormField } from '../../../types/reservation';
import type { HolderValues } from './holderValidation';
import type { HolderRoute } from './holderRoute';
import { useTicketHolderForm } from './useTicketHolderForm';
import { useDismissOnBlur } from '../hooks/useDismissOnBlur';

import { Theme } from '@theme';

// The fields are plain TextInputs, which the sheet ignores for the keyboard, and Android runs adjustNothing.
const KeyboardAwareSheetScrollView = listenToKeyboardEvents(BottomSheetScrollView);

const SHEET_TOP_GAP = 64;
const FOOTER_BOTTOM_PADDING = Platform.OS === 'ios' ? 32 : 16;

type OnFieldChange = (field: TicketPersonFormField, value: string | boolean) => void;

type HolderFieldProps = {
  field: TicketPersonFormField;
  certificateType: string | undefined;
  onFieldChange: OnFieldChange;
};

/** A Phone field: its country prefix lives beside it in the form, under `values.<id>_prefix`. */
const HolderPhoneField = ({ field, onFieldChange }: Omit<HolderFieldProps, 'certificateType'>) => {
  const { control, setValue } = useFormContext<{ values: HolderValues }>();
  const prefixName = `values.${field.dynamicAttributeId}_prefix` as const;
  const prefix = useWatch({ control, name: prefixName });

  return (
    <TicketFormField
      name={`values.${field.dynamicAttributeId}`}
      field={field}
      value=""
      onChange={(value) => onFieldChange(field, value)}
      countryCodeValue={prefix == null ? '' : String(prefix)}
      onChangeCountryCode={(value) => setValue(prefixName, value)}
    />
  );
};

const HolderField = ({ field, certificateType, onFieldChange }: HolderFieldProps) => {
  const t = useT();
  if (field.ticketPersonMap === 'Phone') {
    return <HolderPhoneField field={field} onFieldChange={onFieldChange} />;
  }
  // The same email message as Save gives (useTicketHolderForm), for the re-check while typing (H4)
  return (
    <TicketFormField
      name={`values.${field.dynamicAttributeId}`}
      field={field}
      value=""
      onChange={(value) => onFieldChange(field, value)}
      certificateType={field.ticketPersonMap === CERT_NUMBER_MAP ? certificateType : undefined}
      invalidEmailMessage={t('Enter a valid email address.')}
    />
  );
};

type HolderFormState = ReturnType<typeof useTicketHolderForm>;

type HolderSheetContentProps = Pick<
  HolderFormState,
  'form' | 'fields' | 'certificateType' | 'loading' | 'loadFailed' | 'genericError' | 'onFieldChange'
>;

const HolderSheetContent = (props: HolderSheetContentProps) => {
  const { form, fields, certificateType, loading, loadFailed, genericError, onFieldChange } = props;
  const t = useT();
  return (
    <View style={styles.content}>
      <Text style={styles.title}>{t('Ticket information')}</Text>
      <Spacer spacing={8} />
      <Text style={styles.intro}>
        {t('Fill in the holder details. Your ticket will be ready as soon as you save.')}
      </Text>
      <Spacer spacing={16} />
      {loading ? (
        <View style={styles.spinner}>
          <AnimatedSpinner />
        </View>
      ) : null}
      {loadFailed ? <Text style={styles.error}>{t('Something went wrong. Please try again.')}</Text> : null}
      {!loading && !loadFailed ? (
        <FormProvider {...form}>
          {fields.map((field, index) => (
            <View key={field.dynamicAttributeId} style={index > 0 ? styles.fieldSpacing : undefined}>
              <HolderField field={field} certificateType={certificateType} onFieldChange={onFieldChange} />
            </View>
          ))}
        </FormProvider>
      ) : null}
      {genericError ? (
        <>
          <Spacer spacing={16} />
          <Text style={styles.error}>{t('Something went wrong. Please try again.')}</Text>
        </>
      ) : null}
    </View>
  );
};

/** Keeps the focused field above the keyboard the way the Reservation form does, per platform. */
const HolderSheetScrollView = ({ children }: { children: React.ReactNode }) =>
  Platform.OS === 'ios' ? (
    <BottomSheetScrollView
      keyboardShouldPersistTaps="handled"
      enableFooterMarginAdjustment
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </BottomSheetScrollView>
  ) : (
    // No contentContainerStyle here: composed with one, the wrapper's keyboard padding is dropped.
    <KeyboardAwareSheetScrollView
      keyboardShouldPersistTaps="handled"
      enableFooterMarginAdjustment
      enableOnAndroid
      extraScrollHeight={20}
      enableResetScrollToCoords={false}
    >
      {children}
    </KeyboardAwareSheetScrollView>
  );

const renderBackdrop = (backdropProps: BottomSheetBackdropProps) => (
  <BottomSheetBackdrop {...backdropProps} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="close" />
);

type FooterState = Pick<HolderFormState, 'loading' | 'loadFailed' | 'saving' | 'save'>;

/** The sheet's footer render: Save stays disabled while loading, after a failed load and while sending. */
const useHolderSheetFooter = ({ loading, loadFailed, saving, save }: FooterState) => {
  const t = useT();
  const bottomInset = useSheetBottomInset();
  return useCallback(
    (footerProps: BottomSheetFooterProps) => (
      <BottomSheetFooter {...footerProps}>
        <View style={[styles.footer, { paddingBottom: FOOTER_BOTTOM_PADDING + bottomInset }]}>
          <PrimaryButton
            primaryLabel={t('Save and get ticket')}
            isDisabled={loading || saving || loadFailed}
            isLoading={saving}
            onPress={save}
          />
        </View>
      </BottomSheetFooter>
    ),
    [t, loading, saving, loadFailed, save, bottomInset],
  );
};

type TicketHolderSheetProps = {
  route: HolderRoute;
  ticketId: number;
  /** Called after a save, or when the ticket turns out to be no longer fillable; the sheet dismisses itself. */
  onDone: () => void;
  /** Called once the sheet has closed, however it was closed. */
  onDismiss: () => void;
};

/** "Ticket information" sheet: loads, validates and saves the holder details of one pending ticket. */
const TicketHolderSheet = ({ route, ticketId, onDone, onDismiss }: TicketHolderSheetProps) => {
  const modalRef = useRef<BottomSheetModalMethods>(null);
  useDismissOnBlur(modalRef, true);
  const { height: screenHeight } = useWindowDimensions();
  const snapPoints = useMemo(() => [screenHeight - SHEET_TOP_GAP], [screenHeight]);

  // The provider cannot reach this modal, so the sheet dismisses itself before reporting back.
  const handleDone = useCallback(() => {
    modalRef.current?.dismiss();
    onDone();
  }, [onDone]);
  const { saving, save, ...holder } = useTicketHolderForm({ route, ticketId, onDone: handleDone });
  const renderFooter = useHolderSheetFooter({ loading: holder.loading, loadFailed: holder.loadFailed, saving, save });

  // The provider mounts the sheet only while a ticket is targeted, so it presents itself on mount.
  useEffect(() => {
    modalRef.current?.present();
  }, []);

  // Never onChange(-1) for closing: a picker presented inside the sheet minimizes it, which fires onChange(-1)
  // but not onDismiss, and clearing the target there would wipe the form.
  return (
    <BottomSheetModal
      ref={modalRef}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enableOverDrag={false}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      footerComponent={renderFooter}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      onDismiss={onDismiss}
      handleComponent={null}
    >
      <HolderSheetScrollView>
        <HolderSheetContent {...holder} />
      </HolderSheetScrollView>
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 24,
  },
  title: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  intro: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  spinner: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  error: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.red[500],
  },
  fieldSpacing: {
    marginTop: 16,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: Theme.colors.white,
  },
});

export default TicketHolderSheet;
