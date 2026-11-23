import type {
  ReservationData,
  ReservationProduct,
  ReservationTicket,
  ProductOption,
  DonationCampaign,
  PaymentMethod,
  MerchantTerm,
  CountryCode,
  TicketPersonFormField,
  TicketFormFieldValue,
} from '../types/reservation';

// ─── Products ────────────────────────────────────────────────────────────────

const mapProductOption = (o: any): ProductOption => ({
  id: o.id ?? o.Id ?? 0,
  name: o.name || o.Name || '',
  price: o.price ?? o.Price ?? 0,
  discountedPrice: o.discountedPrice ?? o.DiscountedPrice ?? null,
  quantity: o.quantity ?? o.Quantity ?? 0,
  minimumOrder: o.minimumOrder ?? o.minimumOrder ?? 0,
  maximumOrder: o.maximumOrder ?? o.MaximumOrder ?? 0,
});

export const mapReservationProducts = (raw: any[]): ReservationProduct[] => {
  if (!Array.isArray(raw)) return [];

  return raw.map((p) => ({
    id: p.id ?? p.Id ?? 0,
    name: p.name || p.Name || '',
    images: Array.isArray(p.images ?? p.Images)
      ? (p.images ?? p.Images).map((img: any) => ({ imageUrl: img.imageUrl || img.ImageUrl || '' }))
      : [],
    productOptions: Array.isArray(p.productOptions ?? p.ProductOptions)
      ? (p.productOptions ?? p.ProductOptions).map(mapProductOption)
      : [],
    isAgeRestricted: p.isAgeRestricted ?? p.IsAgeRestricted ?? false,
    isDigital: p.isDigital ?? p.IsDigital ?? false,
    canBeShipped: p.canBeShipped ?? p.CanBeShipped ?? false,
    canBeCollectedOnSite: p.canBeCollectedOnSite ?? p.CanBeCollectedOnSite ?? false,
    onSitePickupDetails: p.onSitePickupDetails ?? p.OnSitePickupDetails ?? null,
    shippingInfo: Array.isArray(p.shippingInfo ?? p.ShippingInfo)
      ? (p.shippingInfo ?? p.ShippingInfo).map((s: any) => ({
          location: s.location ?? s.Location ?? 1,
          priceSingleUnit: s.priceSingleUnit ?? s.PriceSingleUnit ?? 0,
          priceAdditionalUnit: s.priceAdditionalUnit ?? s.PriceAdditionalUnit ?? 0,
        }))
      : null,
    isPerTicket: p.isPerTicket ?? p.IsPerTicket ?? false,
    minimumQuantity: p.minimumQuantity ?? p.MinimumQuantity ?? null,
    // Cart quantities are always empty on load — populated by user interaction
    optionQuantities: [],
    ticketOptionQuantities: {},
  }));
};

// ─── Tickets ──────────────────────────────────────────────────────────────────

export const mapReservationTickets = (raw: any[]): ReservationTicket[] => {
  if (!Array.isArray(raw)) return [];

  return raw.map((t) => ({
    id: t.id ?? t.Id ?? 0,
    formFields: Array.isArray(t.formFields ?? t.FormFields)
      ? (t.formFields ?? t.FormFields).map(
          (f: any): TicketFormFieldValue => ({
            id: f.id || f.Id || '',
            value: f.value || f.Value || '',
          }),
        )
      : [],
    priceListItem: {
      id: t.priceListItem?.id ?? t.PriceListItem?.Id ?? 0,
      name: t.priceListItem?.name || t.PriceListItem?.Name || '',
    },
    discount: {
      id: t.discount?.id ?? t.Discount?.Id ?? 0,
      name: t.discount?.name || t.Discount?.Name || '',
      isKidsTicket: t.discount?.isKidsTicket ?? t.Discount?.IsKidsTicket ?? false,
    },
    price: t.price ?? t.Price ?? 0,
    seat: {
      id: t.seat?.id ?? t.Seat?.Id ?? 0,
      name: t.seat?.name || t.Seat?.Name || '',
      row: t.seat?.row || t.Seat?.Row,
      section: t.seat?.section || t.Seat?.Section,

      number: t.seat?.number || t.Seat?.Number,
      isNumbered: t.seat?.isNumbered ?? t.Seat?.IsNumbered ?? false,
    },
  }));
};

// ─── Donation campaign ────────────────────────────────────────────────────────

const mapDonationCampaign = (raw: any): DonationCampaign | null => {
  if (!raw) return null;

  return {
    id: raw.id ?? raw.Id ?? 0,
    title: raw.title || raw.Title || '',
    description: raw.description || raw.Description || '',
    minAmount: raw.minAmount ?? raw.MinAmount ?? 0,
    maxAmount: raw.maxAmount ?? raw.MaxAmount ?? 0,
    defaultAmount: raw.defaultAmount ?? raw.DefaultAmount ?? 0,
    stepAmount: raw.stepAmount ?? raw.StepAmount ?? 0,
    minAmountPerTicket: raw.minAmountPerTicket ?? raw.MinAmountPerTicket ?? 0,
    maxAmountPerTicket: raw.maxAmountPerTicket ?? raw.MaxAmountPerTicket ?? 0,
    activeFrom: raw.activeFrom ?? raw.ActiveFrom ?? null,
    activeTo: raw.activeTo ?? raw.ActiveTo ?? null,
    disableAmountTyping: raw.disableAmountTyping ?? raw.DisableAmountTyping ?? false,
    amountIsInPercent: raw.amountIsInPercent ?? raw.AmountIsInPercent ?? false,
    perTicketAmountIsInPercent: raw.perTicketAmountIsInPercent ?? raw.PerTicketAmountIsInPercent ?? false,
    donationImageUrl:
      `https://www.more.com/${raw.donationImageUrl}` || `https://www.more.com/${raw.DonationImageUrl}` || '',
    quantityBased: raw.quantityBased ?? raw.QuantityBased ?? false,
    minQuantity: raw.minQuantity ?? raw.MinQuantity ?? 0,
    maxQuantity: raw.maxQuantity ?? raw.MaxQuantity ?? 0,
    donationAmountLabel: raw.donationAmountLabel || raw.DonationAmountLabel || '',
    currencyCode: raw.currencyCode || raw.CurrencyCode || '',
    currencySymbol: raw.currencySymbol || raw.CurrencySymbol || '',
  };
};

// ─── Payment methods ──────────────────────────────────────────────────────────

const mapPaymentMethods = (raw: any[]): PaymentMethod[] => {
  if (!Array.isArray(raw)) return [];

  return raw.map((m) => ({
    name: m.name || m.Name || '',
    type: m.type || m.Type || 0,
    isActive: m.active ?? m.Active ?? false,
  }));
};

// ─── Merchant terms ───────────────────────────────────────────────────────────

const mapMerchantTerms = (raw: any[]): MerchantTerm[] => {
  if (!Array.isArray(raw)) return [];

  return raw.map((t) => ({
    id: t.id ?? t.Id ?? t.termsId ?? t.TermsId ?? 0,
    text: t.text || t.Text || t.label || t.Label || '',
    isMandatory: t.isMandatory ?? t.IsMandatory ?? false,
  }));
};

// ─── Ticket person form fields ────────────────────────────────────────────────

export const mapTicketPersonFormFields = (raw: any[]): TicketPersonFormField[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map((f) => ({
    dynamicAttributeId: f.dynamicAttributeId || '',
    dataTypeCode: f.dataTypeCode ?? 0,
    attributeName: f.attributeName || '',
    sortOrder: f.sortOrder ?? 0,
    required: f.required ?? false,
    ticketPersonMap: f.ticketPersonMap ?? null,
    pickListOptions: Array.isArray(f.pickListOptions)
      ? f.pickListOptions.map((o: any) => ({
          dynamicPickListOptionID: o.dynamicPickListOptionID || '',
          displayText: o.displayText || '',
          optionValue: o.optionValue || '',
          sortOrder: o.sortOrder ?? 0,
        }))
      : [],
    content: f.content || '',
    width: f.width ?? 100,
    visibleWhere: f.visibleWhere ?? 1,
    notRequiredForFreeTickets: f.notRequiredForFreeTickets ?? false,
  }));
};

// ─── Root mapper ─────────────────────────────────────────────────────────────

/**
 * Maps the raw GET /reservations/{id} response to the typed ReservationData shape.
 * The API response may be nested under a `data` envelope — pass the inner data object.
 */
export const mapReservationData = (raw: any): ReservationData => ({
  reservationId: raw.reservationId || raw.ReservationId || '',
  status: raw.status || raw.Status || 'Pending',
  tickets: mapReservationTickets(raw.tickets ?? raw.Tickets ?? []),
  products: mapReservationProducts(raw.products ?? raw.Products ?? []),
  currency: raw.currency || raw.Currency || '€',
  venue: {
    name: raw.venue?.name || raw.Venue?.Name || '',
    city: raw.venue?.city || raw.Venue?.City || '',
    address: raw.venue?.address || raw.Venue?.Address,
  },
  playTitle: raw.playTitle || raw.PlayTitle || '',
  playType: raw.playType || raw.PlayType || null,
  eventDate: raw.eventDate || raw.EventDate || '',
  playUrl: raw.playUrl || raw.PlayUrl || '',
  eventImage:
    raw.eventImage?.imageUrl || raw.EventImage?.ImageUrl
      ? { imageUrl: raw.eventImage?.imageUrl || raw.EventImage?.ImageUrl || '' }
      : null,
  producer: {
    name: raw.producer?.name || raw.Producer?.Name || '',
    id: raw.producer?.id ?? raw.Producer?.Id ?? 0,
  },
  expiresAt: raw.expiresAt || raw.ExpiresAt || '',
  donationCampaign: mapDonationCampaign(raw.donationCampaign ?? raw.DonationCampaign),
  paymentMethods: mapPaymentMethods(raw.paymentMethods ?? raw.PaymentMethods ?? []),
  allowInvoicing: raw.allowInvoicing ?? raw.AllowInvoicing ?? false,
  merchantTerms: mapMerchantTerms(raw.merchantTerms ?? raw.MerchantTerms ?? []),
  culture: raw.culture || raw.Culture || 'en-US',
  totalPrice: raw.totalPrice ?? raw.TotalPrice ?? 0,
  ticketPersonFormFields: mapTicketPersonFormFields(raw.ticketPersonFormFields ?? raw.TicketPersonFormFields ?? []),
  customDate: raw.customDate ?? null,
  customTime: raw.customTime ?? null,
  ticketPersonAfterPurchase: raw.ticketPersonAfterPurchase ?? raw.TicketPersonAfterPurchase ?? false,
});

// ─── Ticket person data ───────────────────────────────────────────────────────

/**
 * Builds the initial empty per-ticket form data map keyed by ticket ID.
 * Each ticket starts with an empty record — fields are populated by user input.
 */
export const initTicketPersonData = (tickets: ReservationTicket[]): Record<string, Record<string, string | boolean>> =>
  tickets.reduce<Record<string, Record<string, string | boolean>>>(
    (acc, ticket) => ({
      ...acc,
      [String(ticket.id)]: ticket.formFields.reduce<Record<string, string | boolean>>(
        (fieldAcc, field) => ({ ...fieldAcc, [field.id]: field.value }),
        {},
      ),
    }),
    {},
  );

// ─── Country codes ────────────────────────────────────────────────────────────

export const mapCountryCodes = (raw: any[]): CountryCode[] => {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((c) => c.prefix || c.Prefix)
    .map((c) => ({
      id: c.id ?? c.Id ?? 0,
      code: c.code || c.Code || '',
      name: c.name || c.Name || '',
      prefix: c.prefix || c.Prefix || '',
      imageUrl: `https://flagcdn.com/w80/${(c.code || c.Code || '').toLowerCase()}.png`,
    }));
};
