import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import { FormProvider, useForm } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';

import TicketFormField from '../src/screens/Reservation/TicketFormField';
import type { TicketPersonFormField } from '../src/types/reservation';

jest.mock('@transifex/react', () => ({ useT: () => (text: string) => text }));
jest.mock('@store', () => ({
  useReservationStore: (select: (state: object) => unknown) => select({ countryCodes: [], reservationData: null }),
  useUserStore: (select: (state: object) => unknown) => select({ cities: [] }),
}));
jest.mock('react-native-render-html', () => () => null);
jest.mock('@components/fields/CustomField', () => () => null);
jest.mock('@components/fields/PhoneField', () => () => null);
jest.mock('@components/fields/PicklistField', () => () => null);
jest.mock('@components/fields/DateField', () => () => null);
jest.mock('@components/fields/CheckboxField', () => () => null);

type Values = { values: Record<string, string> };

const EMAIL_FIELD = {
  dynamicAttributeId: 'email',
  dataTypeCode: 0,
  attributeName: 'Email',
  ticketPersonMap: 'Email',
  required: true,
  pickListOptions: [],
} as unknown as TicketPersonFormField;

let form: UseFormReturn<Values> | undefined;

const Harness = ({ message }: { message?: string }) => {
  const methods = useForm<Values>({ mode: 'onSubmit', defaultValues: { values: {} } });
  form = methods;
  return (
    <FormProvider {...methods}>
      <TicketFormField
        name="values.email"
        field={EMAIL_FIELD}
        value=""
        onChange={() => undefined}
        invalidEmailMessage={message}
      />
    </FormProvider>
  );
};

/** The message the field's own rule gives "abc", as the re-check while typing runs it. */
const invalidEmailMessage = async (message?: string) => {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(<Harness message={message} />);
  });
  await act(async () => {
    form!.setValue('values.email', 'abc');
    await form!.trigger('values.email');
  });
  const error = form!.getFieldState('values.email').error?.message;
  act(() => renderer?.unmount());
  return error;
};

test('keeps the Reservation message when the caller gives none', async () => {
  expect(await invalidEmailMessage()).toBe('Invalid email address');
});

test('shows the message the holder sheet gives', async () => {
  expect(await invalidEmailMessage('Enter a valid email address.')).toBe('Enter a valid email address.');
});
