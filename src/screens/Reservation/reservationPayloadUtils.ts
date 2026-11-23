import type {
  CountryCode,
  DeliveryMethod,
  FinalizePayload,
  FinalizeProduct,
  ReservationFormValues,
  ReservationTicket,
  StoreProduct,
  TicketPersonFormField,
} from '../../types/reservation';

const NAME_MAPS = new Set(['FirstName', 'LastName']);

/** Strip characters not valid in a name field (mirrors web's filterNameInput). */
function filterNameInput(value: string): string {
  return value.replace(/[^a-zA-ZÀ-ÿ\u0370-\u03FF\u1F00-\u1FFF\s'-]/g, '');
}

/**
 * Resolves mobile digits and mobileCountryCode from form values.
 * - Logged-in users store phone as "prefix digits" (e.g. "30 6912345678")
 * - Guests have digits in phonenumber and the prefix in countryCode (e.g. "30")
 */
function getMobileFields(
  phonenumber: string,
  countryCode: string | null,
  countryCodes: CountryCode[],
): { mobile: string; mobileCountryCode: string } {
  if (phonenumber?.includes(' ')) {
    const spaceIdx = phonenumber.indexOf(' ');
    const prefix = phonenumber.slice(0, spaceIdx);
    const number = phonenumber.slice(spaceIdx + 1);
    const code = countryCodes.find((c) => c.prefix === prefix)?.code ?? '';
    return { mobile: number, mobileCountryCode: code };
  }
  const code = countryCode
    ? (countryCodes.find((c) => c.prefix === countryCode)?.code ?? '')
    : '';
  return { mobile: phonenumber, mobileCountryCode: code };
}

function getSelectedProducts(products: StoreProduct[]) {
  const lines: FinalizeProduct[] = [];

  for (const p of products) {
    if (!p.isPerTicket) {
      for (const q of p.optionQuantities) {
        if (q.quantity > 0) {
          lines.push({ productId: p.id, optionId: q.optionId, quantity: q.quantity, ticketId: null });
        }
      }
    } else {
      for (const [ticketIdStr, qtys] of Object.entries(p.ticketOptionQuantities ?? {})) {
        for (const q of qtys) {
          if (q.quantity > 0) {
            lines.push({ productId: p.id, optionId: q.optionId, quantity: q.quantity, ticketId: Number(ticketIdStr) });
          }
        }
      }
    }
  }

  return lines;
}

/** Converts DD/MM/YYYY → DD-MM-YYYY to match the web API format. */
function formatDateForApi(value: string): string {
  return value.replace(/\//g, '-');
}

/**
 * Turns one ticket's form values into the attributes the server expects: drops null, '' and false values
 * and the `_prefix` keys, sends a Phone as `+<prefix> <digits>` (default prefix 30), filters names and
 * turns date slashes into dashes.
 */
export function toTicketPersonAttributes(
  fields: TicketPersonFormField[],
  data: Record<string, string | boolean | null | undefined>,
): { attributeId: string; dynamicValue: string }[] {
  const nameAttributeIds = new Set(
    fields
      .filter((f) => f.ticketPersonMap !== null && NAME_MAPS.has(f.ticketPersonMap))
      .map((f) => f.dynamicAttributeId),
  );

  const dateAttributeIds = new Set(
    fields
      .filter((f) => f.dataTypeCode === 3)
      .map((f) => f.dynamicAttributeId),
  );

  const phoneAttributeIds = new Set(
    fields
      .filter((f) => f.ticketPersonMap === 'Phone')
      .map((f) => f.dynamicAttributeId),
  );

  return Object.entries(data)
    .filter(([, value]) => value !== null && value !== '' && value !== false)
    .filter(([attributeId]) => !attributeId.endsWith('_prefix'))
    .map(([attributeId, dynamicValue]) => {
      let strVal = String(dynamicValue);
      const prefix = phoneAttributeIds.has(attributeId)
        ? (data[`${attributeId}_prefix`] as string | undefined) || '30'
        : undefined;
      if (prefix) {
        strVal = `+${prefix} ${strVal}`;
      } else if (nameAttributeIds.has(attributeId)) {
        strVal = filterNameInput(strVal);
      } else if (dateAttributeIds.has(attributeId)) {
        strVal = formatDateForApi(strVal);
      }
      return { attributeId, dynamicValue: strVal };
    });
}

function getTicketPersons(
  tickets: ReservationTicket[],
  ticketPersonData: Record<string, Record<string, string | boolean>>,
  ticketPersonFormFields: TicketPersonFormField[],
) {
  return tickets.map((ticket) => {
    const attributes = toTicketPersonAttributes(ticketPersonFormFields, ticketPersonData[ticket.id] ?? {}).map(
      (attribute) => ({ ticketId: ticket.id, ...attribute }),
    );
    return { ticketId: ticket.id, seatId: ticket.seat?.id, attributes };
  });
}

export function buildFinalizePayload(
  values: ReservationFormValues,
  paymentMethod: string,
  reservationId: string,
  products: StoreProduct[],
  tickets: ReservationTicket[],
  ticketPersonData: Record<string, Record<string, string | boolean>>,
  ticketPersonFormFields: TicketPersonFormField[],
  donationAmount: number,
  _acceptedTerms: Record<number, boolean>,
  countryCodes: CountryCode[],
): FinalizePayload {
  const { mobile, mobileCountryCode } = getMobileFields(
    values.phonenumber,
    values.countryCode,
    countryCodes,
  );

  const requiresShipping = values.deliveryMethodId === ('3' as DeliveryMethod);

  const shippingContact = requiresShipping
    ? {
        firstName: values.firstName,
        lastName: values.lastName,
        mobile: values.phonenumber,
        address: `${values.shippingStreet ?? ''} ${values.shippingNumber ?? ''}`.trim(),
        city: values.shippingCity ?? '',
        country: values.shippingCountry || 'GR',
        area: values.shippingArea ?? '',
        postalCode: values.shippingPostcode ?? '',
      }
    : undefined;

  const acceptedTermsArray = Object.entries(values.merchantTerms ?? {})
    .filter(([, accepted]) => accepted)
    .map(([id]) => Number(id));

  const billing =
    values.billing?.type === 'invoice'
      ? {
          type: values.billing.type as 'receipt' | 'invoice',
          vatNumber: values.billing.vatNumber,
          companyName: values.billing.companyName,
          business: values.billing.business,
          taxOffice: values.billing.taxOffice,
          address: values.billing.address,
          city: values.billing.city,
          postalCode: values.billing.postalCode,
          country: values.billing.country,
        }
      : { type: 'receipt' as const };

  return {
    reservationId,
    contact: {
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
      mobile,
      mobileCountryCode,
    },
    ...(shippingContact && { shippingContact }),
    products: getSelectedProducts(products),
    donationAmount: donationAmount > 0 ? donationAmount : null,
    ticketPersons: getTicketPersons(tickets, ticketPersonData, ticketPersonFormFields),
    acceptedTerms: acceptedTermsArray,
    paymentMethod,
    billing,
    sendSms: false,
  };
}
