/**
 * TypeScript interfaces for Order Details
 * Based on VB.NET OrderService backend models
 */

export type OrderStatus = 'CO' | 'PE' | 'CN' | 'IN'; // Completed, Pending, Cancelled, In Progress
export type TicketStatus = 'CO' | 'PE' | 'CN';
export type ProductStatus = 'CO' | 'PE' | 'CN';

/**
 * Main order details response from GetOrderDetails API
 */
export interface OrderDetails {
  id: string;
  status: OrderStatus;
  eventDateTime: string; // ISO date string
  reservationDateTime: string; // ISO date string
  eventId: number;
  venueName: string;
  venueAddress: string;
  venueArea: string;
  venueCity: string;
  venueMapUrl: string;
  producerName: string;
  eventName: string;
  imageUrl: string; // Event thumbnail, same URL format as OrderTicket.imageUrl
  isStreaming: boolean;
  ticketsCount: number;
  pendingTicketsCount: number;
  cancelledTicketsCount: number;
  productsCount: number;
  pendingProductsCount: number;
  cancelledProductsCount: number;
  totalTickets: number;
  totalProducts: number;
  culture: string;
  customDate: string;
  customTime: string;
  allowCancel: boolean;
  cancellationPolicy: number;
  cancelUntil: string; // ISO date string
  allowUpdate: boolean;
  eventGroupCode: string;
  payUntil: string; // ISO date string
  payWithCashCode: number;
  eventUrl: string;
  producerId: number;
  playId: number;
  outstandingAmount: string; // Formatted with currency symbol
  requestKey: string;
  mastercardCampaignEndDate: string; // ISO date string
  isGovWalletEnabled: boolean;
  hasSameEmail: boolean;
  isSeasonTicket: boolean;
  isReleaseSeatAllowed: boolean;
  releaseSeatPolicy: number;
  releaseSeatPolicyDays: string;
  isReleaseSeatRefundable: boolean;
  tellerBaseUrl: string;
  travelBaseUrl: string;
  hasMastercardCoupon: boolean;
  mastercardCoupon?: string;
  isUnpaidServiceFee: boolean;
  hasPendingServiceFeePayment: boolean;
  mastercardLandingPageUrl: string;
  showAppPromo: boolean;
  barcodeType: 'qrcode' | 'barcode';
}

export type GovTicketType = 'adult' | 'minor' | 'foreign'

/**
 * Individual ticket details from GetOrderTickets API
 */
export interface OrderTicket {
  id: number;
  rowSeat: string;
  eventId: number;
  status: TicketStatus;
  title: string;
  eventDateTime: string; // ISO date string
  location: string;
  nameSurname: string;
  hasSameEmail: boolean;
  section: string;
  zone: string;
  price: string; // Formatted with currency symbol
  priceRaw: number;
  culture: string;
  barcode: string; // Last 10 characters (already trimmed by backend)
  contentId: string; // Guid
  imageUrl: string;
  customDate: string;
  customTime: string;
  arrivalTime: string;
  isGovWalletEnabled: boolean;
  govStatus: string;
  govShowBarcode: boolean;
  govTicketType: GovTicketType;
  publicCode: string;
  holderDetailsMissing: boolean; // true while the ticket's holder details are still to be filled in after purchase
  isDeliveryAllowed: boolean;
  allowCancel: boolean;
  cancellationPolicy: number;
  cancelUntil: string; // ISO date string
}

/**
 * Individual season ticket event from GetSeasonTicketEvents API
 * releaseState: 1 = Available, 0 = Released, -1 = Unavailable
 */
export interface SeasonEvent {
  id: number; // EventId (LinkedEventId)
  ticketId: number;
  refundAmount: number | null;
  serialNumber: string;
  title: string;
  eventDate: string;
  eventDateTime: string;
  fullName: string;
  section: string;
  seat: string;
  releaseState: number; // 1=Available, 0=Released, -1=Unavailable
  releaseByDate: string;
  releaseBy: string; // Formatted date e.g. "15 Mar"
  shouldRefundAfterSale: boolean;
  compositeId: string; // Client-side derived: `${id}-${ticketId}`
}

/**
 * Individual product details from GetOrderProducts API
 */
export interface OrderProduct {
  id: number;
  status: ProductStatus;
  barcode: string; // Last 10 characters (already trimmed by backend)
  price: string; // Formatted with currency symbol
  contentId: string; // Guid
  productId: number;
  title: string;
  imageUrl: string;
  deliveryInformation: string;
}

/**
 * Payment and billing breakdown from GetOrderPayment API
 */
export interface OrderPayment {
  totalAmount: string; // Formatted with currency symbol
  ticketsAmount: string; // Formatted with currency symbol
  id: string; // Transaction ID
  serviceFee?: string; // Formatted with currency symbol
  serviceFeeReceiptUrl?: string;
  donationFee?: string; // Formatted with currency symbol
  donationFeeReceiptUrl?: string;
  productsAmount?: string; // Formatted with currency symbol
  ticketsReceiptUrl?: string;
  hasTicketsReceiptPdf: boolean;
  hasServiceFeeReceiptPdf: boolean;
}

/**
 * Streaming event information from GetStreamingInfo API
 */
export interface StreamingInfo {
  code: string; // Streaming code (last 10 chars of barcode)
  streamingUrl: string;
}

/**
 * Order status check response from GetOrderStatus API
 */
export interface OrderStatusInfo {
  orderStatus: OrderStatus;
  areTicketsEnabled: boolean;
  areProductsEnabled: boolean;
}

/**
 * Order layout feature flags from GetOrderLayoutInfo API
 */
export interface OrderLayoutInfo {
  isGovEnabled: boolean;
  isDelayedTicketDeliveryEnabled: boolean;
  hasMastercardCoupon: boolean;
  playId: number;
  producerId: number;
  orderStatus: OrderStatus;
  unpaidServiceFee: number;
  unpaidDonationFee: number;
  donationCampaignId: number;
  eventId: number;
}

export interface OrderProducersInfo {
  name: string;
  code: string;
  fiscalOffice: string;
  fiscalCode: string;
  phone: string;
  fax: string | null;
  email: string;
  country: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
  profession: string;
  friendlyName: string;
}

export interface EventProperties {
  eventId: number;
  duration: number;
  intermission: number;
  isStreaming: boolean | null;
  hasSeats: boolean | null;
  hasParking: boolean | null;
  accessibility: number;
  accessInfo: string;
  producerId: number | null;
  producerName: string;
  allowCancel: boolean;
  cancellationPolicy: number;
  allowUpdate: boolean;
  venueId: number;
  venueName: string;
  venueMapUrl: string;
  venueLatitude: number | null;
  venueLongitude: number | null;
  ticketDeliveryDelay: string;
  hasNumberedSeats: boolean;
  hasTwoLevelFloorplan: boolean;
  hasUnnumberedSections: boolean;
  soldOut: boolean;
}
