import { buildFinalizePayload } from '../src/screens/Reservation/reservationPayloadUtils';
import type {
  CountryCode,
  ReservationFormValues,
  ReservationTicket,
  TicketPersonFormField,
} from '../src/types/reservation';

const field = (over: Partial<TicketPersonFormField>): TicketPersonFormField => ({
  dynamicAttributeId: 'attr',
  dataTypeCode: 0,
  attributeName: 'Attribute',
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

const ticket = (id: number, seatId: number): ReservationTicket => ({
  id,
  formFields: [],
  priceListItem: { id: 1, name: 'Adult' },
  discount: { id: 0, name: '', isKidsTicket: false },
  price: 10,
  seat: { id: seatId, name: `S${seatId}` },
});

const VALUES: ReservationFormValues = {
  phonenumber: '6912345678',
  countryCode: '30',
  firstName: 'Maria',
  lastName: 'Papa',
  email: 'maria@example.com',
  deliveryMethodId: '1' as ReservationFormValues['deliveryMethodId'],
  shippingStreet: '',
  shippingNumber: '',
  shippingPostcode: '',
  shippingArea: '',
  shippingCity: '',
  shippingCountry: '',
  ticketPersonData: {},
  billing: {
    type: 'receipt',
    vatNumber: '',
    companyName: '',
    business: '',
    taxOffice: '',
    address: '',
    city: '',
    postalCode: '',
    country: '',
  },
  acceptedToS: true,
  acceptedReceiveUpdates: false,
  merchantTerms: {},
};

const COUNTRY_CODES: CountryCode[] = [{ id: 1, code: 'GR', name: 'Greece', prefix: '30', imageUrl: '' }];

const build = (
  tickets: ReservationTicket[],
  ticketPersonData: Record<string, Record<string, string | boolean>>,
  fields: TicketPersonFormField[],
) => buildFinalizePayload(VALUES, 'card', 'res-1', [], tickets, ticketPersonData, fields, 0, {}, COUNTRY_CODES);

describe('reservationPayload', () => {
  it('buildFinalizePayload sends phone as +prefix digits and drops _prefix keys', () => {
    const fields = [
      field({ dynamicAttributeId: 'phone', ticketPersonMap: 'Phone' }),
      field({ dynamicAttributeId: 'phone2', ticketPersonMap: 'Phone' }),
    ];
    const data = { '11': { phone: '6912345678', phone_prefix: '44', phone2: '6900000000' } };

    expect(build([ticket(11, 501)], data, fields).ticketPersons).toEqual([
      {
        ticketId: 11,
        seatId: 501,
        attributes: [
          { ticketId: 11, attributeId: 'phone', dynamicValue: '+44 6912345678' },
          { ticketId: 11, attributeId: 'phone2', dynamicValue: '+30 6900000000' },
        ],
      },
    ]);
  });

  it('buildFinalizePayload filters names, converts dates and drops blank values', () => {
    const fields = [
      field({ dynamicAttributeId: 'first', ticketPersonMap: 'FirstName' }),
      field({ dynamicAttributeId: 'last', ticketPersonMap: 'LastName' }),
      field({ dynamicAttributeId: 'birth', dataTypeCode: 3 }),
      field({ dynamicAttributeId: 'note' }),
      field({ dynamicAttributeId: 'agree', dataTypeCode: 1 }),
    ];
    const data = {
      '11': { first: 'Ma-ria 2', last: "O'Neil#", birth: '01/02/2000', note: '', agree: true, off: false },
      '12': {},
    };

    expect(build([ticket(11, 501), ticket(12, 502)], data, fields).ticketPersons).toEqual([
      {
        ticketId: 11,
        seatId: 501,
        attributes: [
          { ticketId: 11, attributeId: 'first', dynamicValue: 'Ma-ria ' },
          { ticketId: 11, attributeId: 'last', dynamicValue: "O'Neil" },
          { ticketId: 11, attributeId: 'birth', dynamicValue: '01-02-2000' },
          { ticketId: 11, attributeId: 'agree', dynamicValue: 'true' },
        ],
      },
      { ticketId: 12, seatId: 502, attributes: [] },
    ]);
  });
});
