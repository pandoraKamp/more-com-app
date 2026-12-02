import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useForm, useWatch, type Control, type UseFormReturn } from 'react-hook-form';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';

import { fetchCities, getCountryCodes } from '@api';
import type { TicketHolderForm } from '../../../api/ticketHolder';
import { useReservationStore, useUserStore } from '@store';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { OrderDetailsToastTypes } from '../../../constants/toast';
import { formatApiErrorParams, logEvent } from '../../../helpers/analyticsHelper';
import { parsePerFieldErrors } from '../../../hooks/useSubmitReservation';
import { mapCountryCodes } from '../../../mappings/getReservation';
import {
  CERT_NUMBER_MAP,
  NATIONALITY_MAP,
  TYPE_OF_CERT_MAP,
  certOptionsForNationality,
  hasNationalityCertPattern,
  orderNationalityCertFields,
} from '../../Reservation/nationalityCertOrder';
import type { TicketPersonFormField } from '../../../types/reservation';
import {
  buildHolderAttributes,
  isHolderNotFillable,
  isWaived,
  mapHolderSaveError,
  validateHolder,
  type HolderMessages,
  type HolderValues,
} from './holderValidation';
import { loadHolderForm, saveHolder, type HolderRoute } from './holderRoute';

// Layout-only data types: not in DataTypeCode, never rendered, and the server rejects a value for them.
const EMPTY_DATA_TYPE = 5;
const OR_SEPARATOR_DATA_TYPE = 6;
const LAYOUT_ONLY_DATA_TYPES = new Set([EMPTY_DATA_TYPE, OR_SEPARATOR_DATA_TYPE]);

type HolderFormValues = { values: HolderValues };
type HolderForm = UseFormReturn<HolderFormValues>;
type Translate = ReturnType<typeof useT>;

type UseTicketHolderFormOptions = {
  route: HolderRoute;
  ticketId: number;
  /** Called once the ticket is saved, or turns out to be no longer fillable. */
  onDone: () => void;
};

const findByMap = (fields: TicketPersonFormField[], map: string) => fields.find((f) => f.ticketPersonMap === map);

const asText = (value: HolderValues[string]): string | undefined => (value == null ? undefined : String(value));

/** Each TypeOfCertificate keeps only the options the selected nationality allows. */
const withCertOptions = (fields: TicketPersonFormField[], nationality: string | undefined, hasPattern: boolean) =>
  fields.map((f) =>
    f.ticketPersonMap === TYPE_OF_CERT_MAP
      ? { ...f, pickListOptions: certOptionsForNationality(nationality, f.pickListOptions, hasPattern) }
      : f,
  );

const holderMessages = (t: Translate): HolderMessages => ({
  required: t('This field is required'),
  invalidCertification: t('Please enter a valid number.'),
  generic: t('Something went wrong. Please try again.'),
  // TicketFormField's own format messages, except the email message the sheet also gives the field (H4).
  fieldErrors: {
    invalidEmail: t('Enter a valid email address.'),
    invalidPhone: t('Invalid phone number'),
    invalidAge: t('Age must be between 1 and 100'),
    cardInvalid: t('Invalid card number'),
    codeInvalid: t('Invalid code'),
    invalidCertification: t('Please enter a valid number.'),
    nationalityNotSelected: t('Select nationality first'),
  },
});

/** Loads the holder form once per ticket; a ticket that is no longer fillable calls `onDone` instead. */
function useHolderFormData(route: HolderRoute, ticketId: number, onDone: () => void) {
  const [data, setData] = useState<TicketHolderForm | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    let cancelled = false;
    loadHolderForm(route, ticketId)
      .then((form) => {
        if (!cancelled) setData(form);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        if (isHolderNotFillable(error)) onDoneRef.current();
        else setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [route, ticketId]);

  return { data, loadFailed, onDoneRef };
}

/** Fetches the phone country codes and the cities when none are loaded, as the Reservation screen does. */
function useHolderLookups(hasCityField: boolean) {
  const setCountryCodes = useReservationStore((state) => state.setCountryCodes);
  const setCities = useUserStore((state) => state.setCities);
  const selectedCountry = useUserStore((state) => state.selectedCountry);
  const language = useUserStore((state) => state.selectedLanguage.code) ?? 'en';

  useEffect(() => {
    if (useReservationStore.getState().countryCodes.length > 0) return;
    getCountryCodes()
      .then((data) => setCountryCodes(mapCountryCodes(data as any[])))
      .catch((error: unknown) => logEvent('get_country_codes_failed', formatApiErrorParams(error)));
  }, [setCountryCodes]);

  useEffect(() => {
    if (hasCityField && useUserStore.getState().cities.length === 0) {
      fetchCities(selectedCountry, language).then(setCities);
    }
  }, [hasCityField, selectedCountry, language, setCities]);

  return useCallback(
    (countryCode: string) => {
      fetchCities(countryCode, language).then(setCities);
    },
    [language, setCities],
  );
}

/** Reads one holder value reactively; undefined when the field does not exist. */
function useWatchedValue(control: Control<HolderFormValues>, attributeId: string | undefined) {
  const value = useWatch({ control, name: `values.${attributeId ?? ''}`, disabled: !attributeId });
  return attributeId ? asText(value) : undefined;
}

/** The Reservation's resets: nationality → certificate type → certificate number, and country → city. */
function useHolderFieldChanges(form: HolderForm, fields: TicketPersonFormField[], hasPattern: boolean) {
  const refetchCities = useHolderLookups(!!findByMap(fields, 'City'));
  const { setValue, clearErrors } = form;

  return useCallback(
    (field: TicketPersonFormField, value: string | boolean) => {
      const certType = findByMap(fields, TYPE_OF_CERT_MAP);
      const certNumber = findByMap(fields, CERT_NUMBER_MAP);
      const clearCertNumber = () => {
        if (!certNumber) return;
        setValue(`values.${certNumber.dynamicAttributeId}`, '');
        clearErrors(`values.${certNumber.dynamicAttributeId}`);
      };
      if (hasPattern && field.ticketPersonMap === NATIONALITY_MAP && certType) {
        const options = certOptionsForNationality(String(value), certType.pickListOptions, hasPattern);
        setValue(`values.${certType.dynamicAttributeId}`, options.length === 1 ? options[0].optionValue : '');
        clearErrors(`values.${certType.dynamicAttributeId}`);
        clearCertNumber();
      } else if (hasPattern && field.ticketPersonMap === TYPE_OF_CERT_MAP) {
        clearCertNumber();
      } else if (field.ticketPersonMap === 'Country') {
        const city = findByMap(fields, 'City');
        if (city) setValue(`values.${city.dynamicAttributeId}`, '');
        refetchCities(String(value));
      }
    },
    [fields, hasPattern, setValue, clearErrors, refetchCities],
  );
}

type SaveContext = {
  form: HolderForm;
  route: HolderRoute;
  ticketId: number;
  data: TicketHolderForm | null;
  fields: TicketPersonFormField[];
  hasPattern: boolean;
  onDoneRef: RefObject<() => void>;
};

/** Shows each message under its rendered field; false when none of them is rendered. */
function showFieldErrors(form: HolderForm, fields: TicketPersonFormField[], errors: Record<string, string>): boolean {
  const rendered = new Set(fields.map((f) => f.dynamicAttributeId));
  const ids = Object.keys(errors).filter((id) => rendered.has(id));
  ids.forEach((id) => form.setError(`values.${id}`, { type: 'server', message: errors[id] }));
  return ids.length > 0;
}

/** Validates against the certificate options the current nationality allows, as they are rendered. */
function findHolderErrors(
  fields: TicketPersonFormField[],
  values: HolderValues,
  ticketPrice: number,
  hasPattern: boolean,
  messages: HolderMessages,
): Record<string, string> {
  const nationalityField = findByMap(fields, NATIONALITY_MAP);
  const nationality = nationalityField ? asText(values[nationalityField.dynamicAttributeId]) : undefined;
  return validateHolder(withCertOptions(fields, nationality, hasPattern), values, ticketPrice, messages);
}

function useMountedRef() {
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  return mountedRef;
}

/** Validates, saves once, and maps the outcome; a save that lands after unmount only calls `onDone`. */
function useHolderSave({ form, route, ticketId, data, fields, hasPattern, onDoneRef }: SaveContext) {
  const t = useT();
  const [saving, setSaving] = useState(false);
  const [genericError, setGenericError] = useState(false);
  const savingRef = useRef(false);
  const mountedRef = useMountedRef();

  const handleSaveError = (error: unknown, messages: HolderMessages) => {
    const outcome = mapHolderSaveError(error, ticketId, messages, (m) => parsePerFieldErrors(m, t));
    if (outcome.kind === 'notFillable') {
      onDoneRef.current();
      return;
    }
    if (!mountedRef.current) return;
    if (outcome.kind === 'generic' || !showFieldErrors(form, fields, outcome.errors)) setGenericError(true);
    savingRef.current = false;
    setSaving(false);
  };

  const save = async () => {
    if (!data || savingRef.current) return;
    savingRef.current = true;
    form.clearErrors();
    setGenericError(false);
    const messages = holderMessages(t);
    const values = form.getValues('values') ?? {};
    const errors = findHolderErrors(fields, values, data.ticketPrice, hasPattern, messages);
    if (showFieldErrors(form, fields, errors)) {
      savingRef.current = false;
      return;
    }
    setSaving(true);
    try {
      await saveHolder(route, ticketId, buildHolderAttributes(fields, values, data.ticketPrice));
    } catch (error: unknown) {
      handleSaveError(error, messages);
      return;
    }
    Toast.show({
      ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
      text1: t('Details saved. Your ticket is ready.'),
      visibilityTime: 3200,
    });
    onDoneRef.current();
  };

  return { save, saving, genericError };
}

/** Loads, validates and saves the holder details of one pending ticket. No value is ever logged or persisted. */
export function useTicketHolderForm({ route, ticketId, onDone }: UseTicketHolderFormOptions) {
  const form = useForm<HolderFormValues>({ mode: 'onSubmit', defaultValues: { values: {} } });
  const { data, loadFailed, onDoneRef } = useHolderFormData(route, ticketId, onDone);

  const fields = useMemo(
    () =>
      data
        ? orderNationalityCertFields(data.fields).filter(
            (f) => !isWaived(f, data.ticketPrice) && !LAYOUT_ONLY_DATA_TYPES.has(f.dataTypeCode),
          )
        : [],
    [data],
  );
  const hasPattern = useMemo(() => hasNationalityCertPattern(fields), [fields]);
  const nationality = useWatchedValue(form.control, findByMap(fields, NATIONALITY_MAP)?.dynamicAttributeId);
  const certificateType = useWatchedValue(form.control, findByMap(fields, TYPE_OF_CERT_MAP)?.dynamicAttributeId);
  const displayFields = useMemo(
    () => withCertOptions(fields, nationality, hasPattern),
    [fields, nationality, hasPattern],
  );

  const onFieldChange = useHolderFieldChanges(form, fields, hasPattern);
  const { save, saving, genericError } = useHolderSave({
    form,
    route,
    ticketId,
    data,
    fields,
    hasPattern,
    onDoneRef,
  });

  return {
    form,
    fields: displayFields,
    certificateType,
    loading: !data && !loadFailed,
    loadFailed,
    saving,
    genericError,
    save,
    onFieldChange,
  };
}
