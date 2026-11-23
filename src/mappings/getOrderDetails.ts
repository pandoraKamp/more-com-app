import dayjs from 'dayjs';
import {
  OrderDetails,
  OrderTicket,
  OrderProduct,
  OrderPayment,
  StreamingInfo,
  OrderStatusInfo,
  OrderLayoutInfo,
  OrderProducersInfo,
  EventProperties,
  SeasonEvent,
} from '../types/orderDetails';

/**
 * Strips language prefix from URLs (e.g., /gr-en/cinema/... -> /cinema/...)
 */
const stripLanguagePrefix = (url: string): string => {
  if (!url) return '';
  return url.replace(/^\/[a-z]{2}-[a-z]{2}\//, '/');
};

/**
 * Maps the raw backend response for order details to frontend model
 * Transforms date formats, status codes, and applies business logic
 */
export const mapOrderDetails = (data: any): OrderDetails => {
  return {
    id: data.id || data.Id || '',
    status: data.status || data.Status || 'CO',
    eventDateTime: data.eventDateTime || data.EventDateTime || '',
    reservationDateTime: data.reservationDateTime || data.ReservationDateTime || '',
    eventId: data.eventId || data.EventId || 0,
    venueName: data.venueName || data.VenueName || '',
    venueAddress: data.venueAddress || data.VenueAddress || '',
    venueArea: data.venueArea || data.VenueArea || '',
    venueCity: data.venueCity || data.VenueCity || '',
    venueMapUrl: data.venueMapUrl || data.VenueMapUrl || '',
    producerName: data.producerName || data.ProducerName || '',
    eventName: data.eventName || data.EventName || '',
    imageUrl: data.imageUrl || data.ImageUrl || '',
    isStreaming: data.isStreaming || data.IsStreaming || false,
    ticketsCount: data.ticketsCount || data.TicketsCount || 0,
    pendingTicketsCount: data.pendingTicketsCount || data.PendingTicketsCount || 0,
    cancelledTicketsCount: data.cancelledTicketsCount || data.CancelledTicketsCount || 0,
    productsCount: data.productsCount || data.ProductsCount || 0,
    pendingProductsCount: data.pendingProductsCount || data.PendingProductsCount || 0,
    cancelledProductsCount: data.cancelledProductsCount || data.CancelledProductsCount || 0,
    totalTickets: data.totalTickets || data.TotalTickets || 0,
    totalProducts: data.totalProducts || data.TotalProducts || 0,
    culture: data.culture || data.Culture || 'en-US',
    customDate: data.customDate || data.CustomDate || '',
    customTime: data.customTime || data.CustomTime || '',
    allowCancel: data.allowCancel ?? data.AllowCancel ?? false,
    cancellationPolicy: data.cancellationPolicy || data.CancellationPolicy || 0,
    cancelUntil: data.cancelUntil || data.CancelUntil || '',
    allowUpdate: data.allowUpdate ?? data.AllowUpdate ?? false,
    eventGroupCode: data.eventGroupCode || data.EventGroupCode || '',
    payUntil: data.payUntil || data.PayUntil || '',
    payWithCashCode: data.payWithCashCode || data.PayWithCashCode || 0,
    eventUrl: stripLanguagePrefix(data.eventUrl || data.EventUrl || ''),
    producerId: data.producerId || data.ProducerId || 0,
    playId: data.playId || data.PlayId || 0,
    outstandingAmount: data.outstandingAmount || data.OutstandingAmount || '€0.00',
    requestKey: data.requestKey || data.RequestKey || '',
    mastercardCampaignEndDate: data.mastercardCampaignEndDate || data.MastercardCampaignEndDate || '',
    isGovWalletEnabled: data.isGovWalletEnabled ?? data.IsGovWalletEnabled ?? false,
    hasSameEmail: data.hasSameEmail ?? data.HasSameEmail ?? false,
    isSeasonTicket: data.isSeasonTicket ?? data.IsSeasonTicket ?? false,
    isReleaseSeatAllowed: data.isReleaseSeatAllowed ?? data.IsReleaseSeatAllowed ?? false,
    releaseSeatPolicy: data.releaseSeatPolicy || data.ReleaseSeatPolicy || 0,
    releaseSeatPolicyDays: data.releaseSeatPolicyDays || data.ReleaseSeatPolicyDays || '',
    isReleaseSeatRefundable: data.isReleaseSeatRefundable ?? data.IsReleaseSeatRefundable ?? false,
    tellerBaseUrl: data.tellerBaseUrl || data.TellerBaseUrl || '',
    travelBaseUrl: data.travelBaseUrl || data.TravelBaseUrl || '',
    hasMastercardCoupon: data.hasMastercardCoupon ?? data.HasMastercardCoupon ?? false,
    mastercardCoupon: data.mastercardCoupon || data.MastercardCoupon,
    isUnpaidServiceFee: data.isUnpaidServiceFee ?? data.IsUnpaidServiceFee ?? false,
    mastercardLandingPageUrl: data.mastercardLandingPageUrl || data.MastercardLandingPageUrl || '',
    showAppPromo: data.showAppPromo ?? data.ShowAppPromo ?? false,
    barcodeType: data.barcodeType || data.BarcodeType || 'qrcode'
  };
};

/**
 * Maps the raw backend response for order tickets to frontend model
 * Handles barcode formatting, pricing, and ticket-specific fields
 */
export const mapOrderTickets = (data: any[]): OrderTicket[] => {
  if (!Array.isArray(data)) return [];

  return data.map((ticket) => ({
    id: ticket.id || ticket.Id || 0,
    rowSeat: ticket.rowSeat || ticket.RowSeat || '',
    eventId: ticket.eventId || ticket.EventId || 0,
    status: ticket.status || ticket.Status || 'PE',
    title: ticket.title || ticket.Title || '',
    eventDateTime: ticket.eventDateTime || ticket.EventDateTime || '',
    location: ticket.location || ticket.Location || '',
    nameSurname: ticket.nameSurname || ticket.NameSurname || '',
    hasSameEmail: ticket.hasSameEmail ?? ticket.HasSameEmail ?? false,
    section: ticket.section || ticket.Section || '',
    zone: ticket.zone || ticket.Zone || '',
    price: ticket.price || ticket.Price || '€0.00',
    priceRaw: ticket.priceRaw || ticket.PriceRaw || 0,
    culture: ticket.culture || ticket.Culture || 'en-US',
    barcode: ticket.barcode || ticket.Barcode || '',
    contentId: ticket.contentId || ticket.ContentId || '',
    imageUrl: ticket.imageUrl || ticket.ImageUrl || '',
    customDate: ticket.customDate || ticket.CustomDate || '',
    arrivalTime: ticket.arrivalTime || ticket.ArrivalTime || '',
    customTime: ticket.customTime || ticket.CustomTime || '',
    isGovWalletEnabled: ticket.isGovWalletEnabled ?? ticket.IsGovWalletEnabled ?? false,
    govStatus: ticket.govStatus || ticket.GovStatus || '',
    govShowBarcode: ticket.govShowBarcode ?? ticket.GovShowBarcode ?? false,
    govTicketType: ticket.govTicketType ?? ticket.GovTicketType ?? null,
    isDeliveryAllowed: ticket.isDeliveryAllowed ?? ticket.IsDeliveryAllowed ?? false,
    allowCancel: ticket.allowCancel ?? ticket.AllowCancel ?? false,
    cancellationPolicy: ticket.cancellationPolicy || ticket.CancellationPolicy || 0,
    cancelUntil: ticket.cancelUntil || ticket.CancelUntil || '',
    publicCode: ticket.publicCode || ticket.PublicCode || "",
    holderDetailsMissing: ticket.holderDetailsMissing ?? ticket.HolderDetailsMissing ?? false,
  }));
};

/**
 * Maps the raw backend response for order products to frontend model
 */
export const mapOrderProducts = (data: any[]): OrderProduct[] => {
  if (!Array.isArray(data)) return [];

  return data.map((product) => ({
    id: product.id || product.Id || 0,
    status: product.status || product.Status || 'PE',
    barcode: product.barcode || product.Barcode || '',
    price: product.price || product.Price || '€0.00',
    contentId: product.contentId || product.ContentId || '',
    productId: product.productId || product.ProductId || 0,
    title: product.title || product.Title || '',
    imageUrl: product.imageUrl || product.ImageUrl || '',
    deliveryInformation: product.deliveryInformation || product.DeliveryInformation || '',
  }));
};

/**
 * Maps the raw backend response for order payment to frontend model
 * Handles financial data, receipts, and transaction details
 */
export const mapOrderPayment = (data: any): OrderPayment => {
  return {
    totalAmount: data.totalAmount || data.TotalAmount || '€0.00',
    ticketsAmount: data.ticketsAmount || data.TicketsAmount || '€0.00',
    id: data.id || data.Id || '',
    serviceFee: data.serviceFee || data.ServiceFee,
    serviceFeeReceiptUrl: data.serviceFeeReceiptUrl || data.ServiceFeeReceiptUrl,
    donationFee: data.donationFee || data.DonationFee,
    donationFeeReceiptUrl: data.donationFeeReceiptUrl || data.DonationFeeReceiptUrl,
    productsAmount: data.productsAmount || data.ProductsAmount,
    ticketsReceiptUrl: data.ticketsReceiptUrl || data.TicketsReceiptUrl,
    hasTicketsReceiptPdf: data.hasTicketsReceiptPdf ?? data.HasTicketsReceiptPdf ?? false,
    hasServiceFeeReceiptPdf: data.hasServiceFeeReceiptPdf ?? data.HasServiceFeeReceiptPdf ?? false,
  };
};

/**
 * Maps the raw backend response for streaming info to frontend model
 */
export const mapStreamingInfo = (data: any): StreamingInfo => {
  return {
    code: data.code || data.Code || '',
    streamingUrl: data.streamingUrl || data.StreamingUrl || '',
  };
};

/**
 * Maps the raw backend response for order status to frontend model
 * Handles both nested ({ orderStatus: { orderStatus: "IN", ... } }) and flat responses
 */
export const mapOrderStatus = (data: any): OrderStatusInfo => {
  // Handle nested response structure from API
  const statusData = data?.orderStatus && typeof data.orderStatus === 'object' ? data.orderStatus : data;

  const result = {
    orderStatus: statusData?.orderStatus || statusData?.OrderStatus || 'PE',
    areTicketsEnabled: statusData?.areTicketsEnabled ?? statusData?.AreTicketsEnabled ?? false,
    areProductsEnabled: statusData?.areProductsEnabled ?? statusData?.AreProductsEnabled ?? false,
  };
  return result;
};

/**
 * Maps the raw backend response for order layout info to frontend model
 */
export const mapOrderLayoutInfo = (data: any): OrderLayoutInfo => {
  return {
    isGovEnabled: data.isGovEnabled ?? data.IsGovEnabled ?? false,
    isDelayedTicketDeliveryEnabled: data.isDelayedTicketDeliveryEnabled ?? data.IsDelayedTicketDeliveryEnabled ?? false,
    hasMastercardCoupon: data.hasMastercardCoupon ?? data.HasMastercardCoupon ?? false,
    playId: data.playId || data.PlayId || 0,
    producerId: data.producerId || data.ProducerId || 0,
    orderStatus: data.orderStatus || data.OrderStatus || 'PE',
    unpaidServiceFee: data.unpaidServiceFee || data.UnpaidServiceFee || 0,
    unpaidDonationFee: data.unpaidDonationFee || data.UnpaidDonationFee || 0,
    donationCampaignId: data.donationCampaignId || data.DonationCampaignId || 0,
    eventId: data.eventId || data.EventId || 0,
  };
};

/**
 * Maps the raw backend response for producer info to frontend model
 * Backend returns an array with a single producer object
 */
export const mapOrderProducersInfo = (data: any): OrderProducersInfo | null => {
  // Backend returns an array, take the first element
  const producer = Array.isArray(data) ? data[0] : data;

  if (!producer) {
    console.warn('[mapOrderProducersInfo] No producer data found');
    return null;
  }

  return {
    name: producer.name || producer.Name || '',
    code: producer.code || producer.Code || '',
    fiscalOffice: producer.fiscalOffice || producer.FiscalOffice || '',
    fiscalCode: producer.fiscalCode || producer.FiscalCode || '',
    phone: producer.phone || producer.Phone || '',
    fax: producer.fax || producer.Fax || null,
    email: producer.email || producer.Email || '',
    country: producer.country || producer.Country || '',
    address: producer.address || producer.Address || '',
    city: producer.city || producer.City || '',
    region: producer.region || producer.Region || '',
    postalCode: producer.postalCode || producer.PostalCode || '',
    profession: producer.profession || producer.Profession || '',
    friendlyName: producer.friendlyName || producer.FriendlyName || '',
  };
};

/**
 * Helper function to format dates consistently
 */
export const formatOrderDate = (date: string, format: string = 'D MMM YYYY, HH:mm'): string => {
  if (!date) return '';
  return dayjs(date).format(format);
};

/**
 * Maps the raw backend response for season ticket events to frontend model
 * Derives client-side compositeId from event id and ticketId
 */
export const mapSeasonEvents = (data: any[]): SeasonEvent[] => {
  if (!Array.isArray(data)) return [];

  return data.map((event) => ({
    id: event.id || event.Id || 0,
    ticketId: event.ticketId || event.TicketId || 0,
    refundAmount: event.refundAmount ?? event.RefundAmount ?? null,
    serialNumber: event.serialNumber || event.SerialNumber || '',
    title: event.title || event.Title || '',
    eventDate: event.eventDate || event.EventDate || '',
    eventDateTime: event.eventDateTime || event.EventDateTime || '',
    fullName: event.fullName || event.FullName || '',
    section: event.section || event.Section || '',
    seat: event.seat || event.Seat || '',
    releaseState: event.releaseState ?? event.ReleaseState ?? -1,
    releaseByDate: event.releaseByDate || event.ReleaseByDate || '',
    releaseBy: event.releaseBy || event.ReleaseBy || '',
    shouldRefundAfterSale: event.shouldRefundAfterSale ?? event.ShouldRefundAfterSale ?? false,
    compositeId: `${event.id || event.Id}-${event.ticketId || event.TicketId}`,
  }));
};

export const mapEventProperties = (data: any): EventProperties => {
  return {
    eventId: data.eventId || data.EventId || 0,
    duration: data.duration || data.Duration || 0,
    intermission: data.intermission || data.Intermission || 0,
    isStreaming: data.isStreaming || data.IsStreaming || null,
    hasSeats: data.hasSeats || data.HasSeats || null,
    hasParking: data.hasParking || data.HasParking || null,
    accessibility: data.accessibility || 0,
    accessInfo: data.accessInfo || '',
    producerId: data.producerId || null,
    producerName: data.producerName || '',
    allowCancel: data.allowCancel || false,
    cancellationPolicy: data.cancellationPolicy || 0,
    allowUpdate: data.allowUpdate || false,
    venueId: data.venueId || 0,
    venueName: data.venueName || '',
    venueMapUrl: data.venueMapUrl || '',
    venueLatitude: data.venueLatitude || null,
    venueLongitude: data.venueLongitude || null,
    ticketDeliveryDelay: data.ticketDeliveryDelay || '',
    hasNumberedSeats: data.hasNumberedSeats || false,
    hasTwoLevelFloorplan: data.hasTwoLevelFloorplan || false,
    hasUnnumberedSections: data.hasUnnumberedSections || false,
    soldOut: data.soldOut || false,
  };
};
