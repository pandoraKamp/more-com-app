import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { Config } from 'react-native-config';
import { useController, useFormContext } from 'react-hook-form';

import { useReservationStore, useUserStore } from '@store';

import CheckboxField from '@components/fields/CheckboxField';
import Divider from '@components/Divider';
import Spacer from '@components/Spacer';
import RegisteredFieldView from './RegisteredFieldView';

import type { ReservationFormValues } from '../../types/reservation';
import { Theme } from '@theme';

const MerchantTermField = ({ termId, html, isMandatory }: { termId: number; html: string; isMandatory: boolean }) => {
  const t = useT();
  const { control } = useFormContext<ReservationFormValues>();
  const { field, fieldState } = useController<ReservationFormValues>({
    name: `merchantTerms.${termId}` as any,
    control,
    rules: { required: isMandatory ? t('You must accept this term to continue') : false },
  });

  return (
    <CheckboxField
      content={html}
      value={!!field.value}
      required={isMandatory}
      helperText={fieldState.error?.message ?? ''}
      onChange={(v) => field.onChange(v)}
    />
  );
};

const ReservationTerms = () => {
  const t = useT();
  const languageCode = useUserStore((state) => state.selectedLanguage?.code) || 'el';
  const reservationData = useReservationStore((state) => state.reservationData);
  const { control } = useFormContext<ReservationFormValues>();

  const terms = reservationData?.merchantTerms ?? [];
  const producerName = reservationData?.producer.name ?? '';

  const tosUrl = `${Config.BASE_URL_HOME}/gr-${languageCode}/terms`;
  const tosHtml = `${t("I accept More.com's")} <a href="${tosUrl}">${t('Terms of Use.')}</a>`;
  const receiveUpdatesHtml = `${t('I wish to receive updates from')} ${producerName}.`;

  const { field: tosField, fieldState: tosState } = useController<ReservationFormValues>({
    name: 'acceptedToS',
    control,
    rules: { required: t('You must accept the Terms of Use to continue') },
  });

  const { field: updatesField } = useController<ReservationFormValues>({
    name: 'acceptedReceiveUpdates',
    control,
  });

  return (
    <View style={styles.container}>
      <Spacer spacing={16} />
      <Divider color={Theme.colors.grey[600]} />
      <Spacer spacing={20} />
      <RegisteredFieldView fieldName="merchantTerms">
        {terms.map((term) => {
          const html = term.isMandatory ? `${term.text}<span class="mandatory"> *</span>` : term.text;
          return (
            <React.Fragment key={term.id}>
              <MerchantTermField termId={term.id} html={html} isMandatory={term.isMandatory} />
              <Spacer spacing={6} />
            </React.Fragment>
          );
        })}
      </RegisteredFieldView>
      <CheckboxField
        content={receiveUpdatesHtml}
        value={!!updatesField.value}
        onChange={(v) => updatesField.onChange(v)}
      />
      <Spacer spacing={6} />
      <RegisteredFieldView fieldName="acceptedToS">
        <CheckboxField
          content={tosHtml}
          value={!!tosField.value}
          required
          helperText={tosState.error?.message ?? ''}
          onChange={(v) => tosField.onChange(v)}
        />
      </RegisteredFieldView>
      <Spacer spacing={20} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
});

export default ReservationTerms;
