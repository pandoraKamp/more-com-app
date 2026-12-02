import {
  buildHolderAttributes,
  isHolderNotFillable,
  mapHolderSaveError,
  validateHolder,
  type HolderMessages,
} from '../src/screens/OrderDetails/holder/holderValidation';
import type { PickListOption, TicketPersonFormField } from '../src/types/reservation';

const field = (id: string, over: Partial<TicketPersonFormField> = {}): TicketPersonFormField => ({
  dynamicAttributeId: id,
  dataTypeCode: 0,
  attributeName: id,
  sortOrder: 0,
  required: false,
  ticketPersonMap: null,
  pickListOptions: [],
  content: '',
  width: 100,
  visibleWhere: 1,
  notRequiredForFreeTickets: false,
  ...over,
});

const AMKA_OPTION: PickListOption = {
  dynamicPickListOptionID: 'opt-5',
  displayText: 'AMKA',
  optionValue: '5',
  sortOrder: 1,
};

// 12345678901 fails the AMKA checksum; 12345678903 passes it.
const INVALID_AMKA = '12345678901';
const VALID_AMKA = '12345678903';

const MESSAGES: HolderMessages = {
  required: 'REQUIRED',
  invalidCertification: 'BAD_AMKA',
  generic: 'GENERIC',
  fieldErrors: {
    invalidEmail: 'BAD_EMAIL',
    invalidPhone: 'BAD_PHONE',
    invalidAge: 'BAD_AGE',
    cardInvalid: 'BAD_CARD',
    codeInvalid: 'BAD_CODE',
    invalidCertification: 'BAD_CERT',
    nationalityNotSelected: 'NO_NATIONALITY',
  },
};

const SAVE_MESSAGES = { required: 'REQUIRED', generic: 'GENERIC' };

const axiosError = (status: number, data: unknown) => ({ response: { status, data } });

const noTellerErrors = () => ({});

describe('validateHolder', () => {
  it('flags an empty required field', () => {
    const fields = [field('name', { required: true })];

    expect(validateHolder(fields, {}, 10, MESSAGES)).toEqual({ name: 'REQUIRED' });
    expect(validateHolder(fields, { name: '   ' }, 10, MESSAGES)).toEqual({ name: 'REQUIRED' });
  });

  it('treats a dash as empty in a required field', () => {
    const fields = [field('name', { required: true })];

    expect(validateHolder(fields, { name: '-' }, 10, MESSAGES)).toEqual({ name: 'REQUIRED' });
  });

  it('waives a notRequiredForFreeTickets field on a free ticket', () => {
    const fields = [field('name', { required: true, notRequiredForFreeTickets: true })];

    expect(validateHolder(fields, {}, 0, MESSAGES)).toEqual({});
    expect(validateHolder(fields, {}, 10, MESSAGES)).toEqual({ name: 'REQUIRED' });
  });

  it('rejects an invalid email', () => {
    const fields = [field('email', { ticketPersonMap: 'Email' })];

    expect(validateHolder(fields, { email: 'not-an-email' }, 10, MESSAGES)).toEqual({ email: 'BAD_EMAIL' });
  });

  it('rejects an invalid AMKA certificate number when the certificate type is 5', () => {
    const fields = [
      field('certType', { ticketPersonMap: 'TypeOfCertificate', dataTypeCode: 4, pickListOptions: [AMKA_OPTION] }),
      field('certNumber', { ticketPersonMap: 'CertificationNumber' }),
    ];

    expect(validateHolder(fields, { certType: '5', certNumber: INVALID_AMKA }, 10, MESSAGES)).toEqual({
      certNumber: 'BAD_CERT',
    });
    expect(validateHolder(fields, { certType: '2', certNumber: INVALID_AMKA }, 10, MESSAGES)).toEqual({});
  });

  it('rejects an invalid value in an Amka field', () => {
    const fields = [field('amka', { ticketPersonMap: 'Amka' })];

    expect(validateHolder(fields, { amka: INVALID_AMKA }, 10, MESSAGES)).toEqual({ amka: 'BAD_AMKA' });
    expect(validateHolder(fields, { amka: 'abc' }, 10, MESSAGES)).toEqual({ amka: 'BAD_AMKA' });
  });

  it('accepts an empty optional field', () => {
    const fields = [field('email', { ticketPersonMap: 'Email' }), field('phone', { ticketPersonMap: 'Phone' })];

    expect(validateHolder(fields, {}, 10, MESSAGES)).toEqual({});
    expect(validateHolder(fields, { email: '-', phone: '' }, 10, MESSAGES)).toEqual({});
  });

  it('returns no errors for a valid form', () => {
    const fields = [
      field('name', { required: true, ticketPersonMap: 'FirstName' }),
      field('email', { required: true, ticketPersonMap: 'Email' }),
      field('phone', { required: true, ticketPersonMap: 'Phone' }),
      field('certType', {
        required: true,
        ticketPersonMap: 'TypeOfCertificate',
        dataTypeCode: 4,
        pickListOptions: [AMKA_OPTION],
      }),
      field('certNumber', { required: true, ticketPersonMap: 'CertificationNumber' }),
      field('amka', { required: true, ticketPersonMap: 'Amka' }),
      field('agree', { required: true, dataTypeCode: 1 }),
      field('notice', { required: true, dataTypeCode: 7 }),
    ];
    const values = {
      name: 'Maria',
      email: 'maria@example.com',
      phone: '6912345678',
      phone_prefix: '30',
      certType: '5',
      certNumber: ` ${VALID_AMKA} `,
      amka: VALID_AMKA,
      agree: true,
    };

    expect(validateHolder(fields, values, 10, MESSAGES)).toEqual({});
  });
});

describe('buildHolderAttributes', () => {
  it('drops blank values and waived fields', () => {
    const fields = [
      field('name'),
      field('comment'),
      field('phone', { ticketPersonMap: 'Phone' }),
      field('waived', { notRequiredForFreeTickets: true }),
      field('missing'),
    ];
    const values = {
      name: 'Maria',
      comment: '-',
      phone: '-',
      phone_prefix: '44',
      waived: 'kept only on a paid ticket',
      missing: undefined,
    };

    expect(buildHolderAttributes(fields, values, 0)).toEqual([{ attributeId: 'name', dynamicValue: 'Maria' }]);
    expect(buildHolderAttributes(fields, values, 10)).toEqual([
      { attributeId: 'name', dynamicValue: 'Maria' },
      { attributeId: 'waived', dynamicValue: 'kept only on a paid ticket' },
    ]);
    expect(buildHolderAttributes(fields, undefined, 10)).toEqual([]);
  });

  it('normalises names, phone and dates like the Reservation payload', () => {
    const fields = [
      field('first', { ticketPersonMap: 'FirstName' }),
      field('phone', { ticketPersonMap: 'Phone' }),
      field('phone2', { ticketPersonMap: 'Phone' }),
      field('birth', { dataTypeCode: 3 }),
    ];
    const values = {
      first: 'Maria1!',
      phone: '6912345678',
      phone_prefix: '44',
      phone2: '6900000000',
      birth: '01/02/2000',
    };

    expect(buildHolderAttributes(fields, values, 10)).toEqual([
      { attributeId: 'first', dynamicValue: 'Maria' },
      { attributeId: 'phone', dynamicValue: '+44 6912345678' },
      { attributeId: 'phone2', dynamicValue: '+30 6900000000' },
      { attributeId: 'birth', dynamicValue: '01-02-2000' },
    ]);
  });
});

describe('mapHolderSaveError', () => {
  it('maps 31000 missingAttributeIds to the required message', () => {
    const error = axiosError(400, {
      errorCode: 31000,
      message: 'missing',
      response: { missingAttributeIds: ['a', 'b'] },
    });

    expect(mapHolderSaveError(error, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({
      kind: 'fields',
      errors: { a: 'REQUIRED', b: 'REQUIRED' },
    });
  });

  it('maps 31001 to its attributeId with the server message', () => {
    const withMessage = axiosError(400, {
      errorCode: 31001,
      message: 'Invalid email',
      response: { attributeId: 'email' },
    });
    const withoutMessage = axiosError(400, { errorCode: 31001, response: { attributeId: 'email' } });

    expect(mapHolderSaveError(withMessage, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({
      kind: 'fields',
      errors: { email: 'Invalid email' },
    });
    expect(mapHolderSaveError(withoutMessage, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({
      kind: 'fields',
      errors: { email: 'GENERIC' },
    });
  });

  it('maps 31004 Teller reasons through the metadata parser for this ticket', () => {
    const metadata = { Tickets: { Ticket: { '@id': '7' } } };
    const parse = jest.fn(() => ({ 7: { a: 'Teller says no' }, 8: { b: 'other ticket' } }));
    const error = axiosError(400, { errorCode: 31004, response: { metadata } });

    expect(mapHolderSaveError(error, 7, SAVE_MESSAGES, parse)).toEqual({
      kind: 'fields',
      errors: { a: 'Teller says no' },
    });
    expect(parse).toHaveBeenCalledWith(metadata);
    expect(mapHolderSaveError(error, 9, SAVE_MESSAGES, parse)).toEqual({ kind: 'generic' });
  });

  it('treats 31002, 31003 and 404 as not fillable', () => {
    expect(mapHolderSaveError(axiosError(422, { errorCode: 31002 }), 7, SAVE_MESSAGES, noTellerErrors)).toEqual({
      kind: 'notFillable',
    });
    expect(mapHolderSaveError({ status: 422, data: { errorCode: 31003 } }, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({
      kind: 'notFillable',
    });
    expect(mapHolderSaveError(axiosError(404, ''), 7, SAVE_MESSAGES, noTellerErrors)).toEqual({ kind: 'notFillable' });
  });

  // A share client error carries the answer as `data` beside `status` and `code` (ShareApiError).
  it('treats a ticket no longer shared (403 32001) as not fillable, and a sign-in refusal (32000) as generic', () => {
    const gone = { status: 403, code: 32001, data: { errorCode: 32001 } };
    const signedOut = { status: 403, code: 32000, data: { errorCode: 32000 } };

    expect(isHolderNotFillable(gone)).toBe(true);
    expect(mapHolderSaveError(gone, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({ kind: 'notFillable' });
    expect(isHolderNotFillable(signedOut)).toBe(false);
    expect(mapHolderSaveError(signedOut, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({ kind: 'generic' });
  });

  it('maps the 310xx body a share client error carries', () => {
    const missing = { status: 400, code: null, data: { errorCode: 31000, response: { missingAttributeIds: ['a'] } } };
    const filled = { status: 422, code: null, data: { errorCode: 31003 } };

    expect(mapHolderSaveError(missing, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({
      kind: 'fields',
      errors: { a: 'REQUIRED' },
    });
    expect(mapHolderSaveError(filled, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({ kind: 'notFillable' });
  });

  it('treats 31005 and unknown errors as generic', () => {
    expect(mapHolderSaveError(axiosError(502, { errorCode: 31005 }), 7, SAVE_MESSAGES, noTellerErrors)).toEqual({
      kind: 'generic',
    });
    expect(mapHolderSaveError(new Error('Network Error'), 7, SAVE_MESSAGES, noTellerErrors)).toEqual({
      kind: 'generic',
    });
    expect(mapHolderSaveError(undefined, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({ kind: 'generic' });
    expect(
      mapHolderSaveError(
        axiosError(400, { errorCode: 31000, response: { missingAttributeIds: [] } }),
        7,
        SAVE_MESSAGES,
        noTellerErrors,
      ),
    ).toEqual({ kind: 'generic' });
  });
});
