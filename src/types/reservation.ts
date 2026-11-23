// ─── Shared ───────────────────────────────────────────────────────────────────

export type OrderStatus = 'Pending' | 'InProgress' | 'Completed' | 'Canceled' | 'Free';

// ─── Get Reservation ─────────────────────────────────────────────────────────

export type PickListOption = {
  dynamicPickListOptionID: string;
  displayText: string;
  optionValue: string;
  sortOrder: number;
};

export type TicketPersonFormField = {
  dynamicAttributeId: string;
  dataTypeCode: number;
  attributeName: string;
  sortOrder: number;
  required: boolean;
  ticketPersonMap: string | null;
  pickListOptions: PickListOption[];
  content: string;
  width: number;
  visibleWhere: number;
  notRequiredForFreeTickets: boolean;
};

export type TicketFormFieldValue = {
  id: string;
  value: string;
};

export type ReservationSeat = {
  id: number;
  name: string;
  row?: string;
  section?: string;
};

export type ReservationPriceListItem = {
  id: number;
  name: string;
};

export type ReservationDiscount = {
  id: number;
  name: string;
  isKidsTicket?: boolean;
};

export type ReservationTicket = {
  id: number;
  formFields: TicketFormFieldValue[];
  priceListItem: ReservationPriceListItem;
  discount: ReservationDiscount;
  price: number;
  seat: ReservationSeat;
};

export type ProductOption = {
  id: number;
  name: string;
  price: number;
  discountedPrice?: number | null;
  quantity: number;
  maximumOrder: number;
  minimumOrder: number;
};

// Matches ShippingLocation enum on the web: Greece=1, Europe=2, Worldwide=3
export type ShippingLocation = 1 | 2 | 3;

export type ShippingInfo = {
  location: ShippingLocation;
  priceSingleUnit: number;
  priceAdditionalUnit: number;
};

export type ReservationProduct = {
  id: number;
  name: string;
  images: { imageUrl: string }[];
  productOptions: ProductOption[];
  isAgeRestricted: boolean;
  isDigital: boolean;
  canBeShipped: boolean;
  canBeCollectedOnSite: boolean;
  onSitePickupDetails: string | null;
  shippingInfo: ShippingInfo[] | null;
  isPerTicket: boolean;
  minimumQuantity: number | null;
};

// ReservationProduct extended with cart state — used in the store, never sent to the API
export type StoreProduct = ReservationProduct & {
  optionQuantities: { optionId: number; quantity: number }[];
  ticketOptionQuantities: Record<string, { optionId: number; quantity: number }[]>;
};

export interface DonationCampaign {
  id: number;
  title: string;
  description: string;
  donationImageUrl: string;
  defaultAmount: number;
  minAmount: number;
  maxAmount: number;
  stepAmount: number;
  minAmountPerTicket?: number | null;
  maxAmountPerTicket?: number | null;
  activeFrom?: string | null;
  activeTo?: string | null;
  disableAmountTyping: boolean;
  minQuantity: number;
  maxQuantity: number;
  amountIsInPercent: boolean;
  perTicketAmountIsInPercent: boolean;
  donationAmountLabel?: string | null;
  quantityBased: boolean;
  currencyCode?: string | null;
  currencySymbol?: string | null;
}

export type PaymentMethodName = 'smart' | '' | 'cash' | 'iris';

export type PaymentMethod = {
  type: 0 | 1 | 2 | 3;
  name: PaymentMethodName;
  isActive: boolean;
};

export type MerchantTerm = {
  id: number;
  text: string;
  isMandatory: boolean;
};

export type ReservationVenue = {
  name: string;
  city: string;
  address?: string;
};

export type ReservationData = {
  reservationId: string;
  status: OrderStatus;
  tickets: ReservationTicket[];
  products: ReservationProduct[];
  currency: string;
  venue: ReservationVenue;
  playTitle: string;
  playType: string | null;
  eventDate: string;
  playUrl: string;
  eventImage: { imageUrl: string } | null;
  producer: { name: string; id: number };
  expiresAt: string;
  donationCampaign: DonationCampaign | null;
  paymentMethods: PaymentMethod[];
  allowInvoicing: boolean;
  merchantTerms: MerchantTerm[] | null;
  culture: string;
  totalPrice: number;
  ticketPersonFormFields: TicketPersonFormField[];
  customDate: string;
  customTime: string;
  ticketPersonAfterPurchase: boolean;
};

export type ReservationResponse = {
  errorCode: number;
  errorSubCode: number;
  success: boolean;
  errorMessage: string;
  data: ReservationData;
};

// ─── Finalize Reservation ────────────────────────────────────────────────────

export type FinalizeContact = {
  firstName: string;
  lastName: string;
  email: string;
  mobile: string;
  mobileCountryCode: string;
};

export type FinalizeShippingContact = {
  firstName: string;
  lastName: string;
  mobile: string;
  address: string;
  city: string;
  country: string;
  area: string;
  postalCode: string;
};

export type FinalizeProduct = {
  productId: number;
  optionId: number;
  quantity: number;
  ticketId: number | null;
};

export type FinalizeTicketAttribute = {
  ticketId: number;
  attributeId: string;
  dynamicValue: string;
};

export type FinalizeTicketPerson = {
  ticketId: number;
  seatId?: number;
  attributes: FinalizeTicketAttribute[];
};

export type FinalizeBilling = {
  type: 'receipt' | 'invoice';
  vatNumber?: string;
  companyName?: string;
  business?: string;
  taxOffice?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  country?: string;
};

export type FinalizePayload = {
  reservationId: string;
  contact: FinalizeContact;
  shippingContact?: FinalizeShippingContact;
  products: FinalizeProduct[];
  donationAmount: number | null;
  ticketPersons: FinalizeTicketPerson[];
  acceptedTerms: number[];
  paymentMethod: string;
  sendSms: boolean;
  billing?: FinalizeBilling;
};

export type FinalizeResponse = {
  paymentUrl?: string;
  errorCode?: number;
  message?: string;
  errorTickets?: number[];
  metadata?: {
    Tickets?: {
      Ticket:
        | Array<{
            '@id': string;
            Field: Array<{ '@attributeid': string; '@reason': string }> | { '@attributeid': string; '@reason': string };
          }>
        | { '@id': string; Field: Array<{ '@attributeid': string; '@reason': string }> };
    };
  };
};

// ─── Country Codes ───────────────────────────────────────────────────────────

export type CountryCode = {
  id: number;
  code: string;
  name: string;
  prefix: string;
  imageUrl: string;
};

export type ReservationScreenParams = {
  reservationId: string;
  sourceStack: 'home' | 'search' | 'orders';
};

export type BillingFormValues = {
  type: 'receipt' | 'invoice';
  vatNumber: string;
  companyName: string;
  business: string;
  taxOffice: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  isGreekCompany?: boolean;
};

export type ReservationFormValues = {
  phonenumber: string;
  countryCode: string | null;
  firstName: string;
  lastName: string;
  email: string;
  deliveryMethodId: DeliveryMethod;
  shippingStreet: string;
  shippingNumber: string;
  shippingPostcode: string;
  shippingArea: string;
  shippingCity: string;
  shippingCountry: string;
  ticketPersonData: Record<string, Record<string, string | boolean>>;
  billing: BillingFormValues;
  acceptedToS: boolean;
  acceptedReceiveUpdates: boolean;
  merchantTerms: Record<string, boolean>;
};

export type GsisCompany = {
  vatNumber: string;
  companyName: string;
  businessActivity: string;
  taxOffice: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
};

export type TicketPersonData = Record<number, Record<string, string | null | undefined>>;

export const PRODUCER_ID_OLYMPIACOS = 2538;
export const PRODUCER_ID_KOK = 4420;

export enum DeliveryMethod {
  Collect = '2',
  Ship = '3',
}
