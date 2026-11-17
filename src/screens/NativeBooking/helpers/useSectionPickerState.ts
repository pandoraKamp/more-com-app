import { useState, useRef } from 'react';
import { Animated as RNAnimated } from 'react-native';

import type { SeatOverview } from '../../../utils/tellerParser';
import { autoSelectSeats } from './floorplanHelper';
import type { SnapDrawerHandle } from '../components/SnapDrawer';
import type { Discount, EventAvailability, SectionOffer } from '../../../types/ticketing';

type Params = {
  availability: EventAvailability;
  offers: SectionOffer[];
  /** Every zone x section pair — used for per-seat price/zone lookups. */
  floorplanOffers: SectionOffer[];
  seatOverview: SeatOverview | null;
  selectedSeatIds: Set<number>;
  setSelectedSeatIds: React.Dispatch<React.SetStateAction<Set<number>>>;
  insetBottom: number;
  onDiscountOverridesChange: (overrides: Record<number, Discount>) => void;
  initialSelectedOffer?: SectionOffer;
  onSelectedOfferChange?: (offer: SectionOffer | null) => void;
};

export const useSectionPickerState = ({
  offers,
  floorplanOffers,
  seatOverview,
  selectedSeatIds,
  setSelectedSeatIds,
  insetBottom,
  onDiscountOverridesChange,
  initialSelectedOffer,
  onSelectedOfferChange,
}: Params) => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  // seatId → Discount override chosen by user in DiscountSheet
  const [discountOverrides, setDiscountOverrides] = useState<Record<number, Discount>>({});
  const [selectedOffer, setSelectedOffer] = useState<SectionOffer | null>(initialSelectedOffer ?? null);
  const [detailNaturalH, setDetailNaturalH] = useState<number | undefined>(undefined);
  const [listCollapsedH, setListCollapsedH] = useState<number | undefined>(undefined);
  const [quantity, setQuantity] = useState(2);
  const [isDetailCollapsed, setIsDetailCollapsed] = useState(false);
  const [isListCollapsed, setIsListCollapsed] = useState(false);

  const drawerHeightAnim = useRef(new RNAnimated.Value(0)).current;
  const snapDrawerRef = useRef<SnapDrawerHandle>(null);

  // CartBottomSheet fixed height: matches minHeight: 78 + insetBottom in CartBottomSheet
  const cartSheetH = 78 + insetBottom;

  const minPrice =
    offers.length > 0 ? Math.min(...offers.flatMap((o) => o.zoneSection.discounts.map((d) => d.price))) : null;

  const maxQty = selectedOffer?.zoneSection.availableSeats ?? 10;

  const selectedZoneSeats =
    selectedOffer && seatOverview
      ? seatOverview.seats.filter((s) => s.zoneId === selectedOffer.zone.id && selectedSeatIds.has(s.seatId))
      : [];

  const totalPrice = seatOverview
    ? seatOverview.seats
        .filter((s) => selectedSeatIds.has(s.seatId))
        .reduce((sum, s) => {
          const offer = floorplanOffers.find((o) => o.zone.id === s.zoneId);
          const effectiveDiscount = discountOverrides[s.seatId] ?? offer?.discount;
          return sum + (effectiveDiscount?.price ?? 0);
        }, 0)
    : 0;

  const cartSeats = seatOverview ? seatOverview.seats.filter((s) => selectedSeatIds.has(s.seatId)) : [];

  const onSeatToggle = (seatId: number) => {
    const updateSeatIds = () =>
      setSelectedSeatIds((prev) => {
        const next = new Set(prev);
        next.has(seatId) ? next.delete(seatId) : next.add(seatId);
        return next;
      });

    if (selectedOffer) {
      setIsDetailCollapsed(true);
      updateSeatIds();
    } else {
      const targetH = listCollapsedH ?? 100 + cartSheetH;
      snapDrawerRef.current?.animateTo(targetH);
      // Defer state updates until after animation so JS thread is free
      setTimeout(() => {
        setIsListCollapsed(true);
        setListCollapsedH((prev) => prev ?? targetH);
        updateSeatIds();
      }, 150);
    }
  };

  const handleSelectSeats = () => {
    if (!selectedOffer || !seatOverview) return;
    const zoneId = selectedOffer.zone.id;
    const currentZoneSelected = new Set(
      seatOverview.seats.filter((s) => s.zoneId === zoneId && selectedSeatIds.has(s.seatId)).map((s) => s.seatId),
    );
    const newIds = autoSelectSeats(seatOverview, zoneId, quantity, currentZoneSelected);
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      newIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const handleClearZoneSeats = () => {
    if (!selectedOffer || !seatOverview) return;
    const zoneSeats = new Set(
      seatOverview.seats.filter((s) => s.zoneId === selectedOffer.zone.id).map((s) => s.seatId),
    );
    setSelectedSeatIds((prev) => new Set([...prev].filter((id) => !zoneSeats.has(id))));
  };

  const handleRemoveSeat = (seatId: number) => {
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      next.delete(seatId);
      return next;
    });
  };

  const handleDeleteAll = () => {
    setSelectedSeatIds(new Set());
    setIsCartOpen(false);
    setSelectedOffer(null);
    setDetailNaturalH(undefined);
    setIsListCollapsed(false);
    setIsDetailCollapsed(false);
    snapDrawerRef.current?.restore();
  };

  const handleExpandList = () => {
    setIsListCollapsed(false);
    snapDrawerRef.current?.restore();
  };

  const handleExpandDetail = () => {
    setIsDetailCollapsed(false);
    snapDrawerRef.current?.restore();
  };

  const handleOpenCart = () => {
    snapDrawerRef.current?.collapse();
    setIsCartOpen(true);
  };

  const handleCloseCart = () => {
    setIsCartOpen(false);
    snapDrawerRef.current?.restore();
  };

  const handleSelectOffer = (offer: SectionOffer) => {
    setSelectedOffer(offer);
    setIsDetailCollapsed(false);
    onSelectedOfferChange?.(offer);
  };

  const handleDiscountChange = (seatId: number, discount: Discount) => {
    setDiscountOverrides((prev) => ({ ...prev, [seatId]: discount }));
    // Notify parent outside the updater — updaters may be called multiple times in StrictMode
    onDiscountOverridesChange({ ...discountOverrides, [seatId]: discount });
  };

  const handleBackToSections = () => {
    setSelectedOffer(null);
    setDetailNaturalH(undefined);
  };

  return {
    // state
    isCartOpen,
    selectedOffer,
    detailNaturalH,
    setDetailNaturalH,
    listCollapsedH,
    setListCollapsedH,
    quantity,
    setQuantity,
    isDetailCollapsed,
    isListCollapsed,
    drawerHeightAnim,
    snapDrawerRef,
    // computed
    cartSheetH,
    minPrice,
    maxQty,
    selectedZoneSeats,
    totalPrice,
    cartSeats,
    // handlers
    onSeatToggle,
    handleSelectSeats,
    handleClearZoneSeats,
    handleRemoveSeat,
    handleDeleteAll,
    handleExpandList,
    handleExpandDetail,
    handleOpenCart,
    handleCloseCart,
    handleSelectOffer,
    handleBackToSections,
    discountOverrides,
    handleDiscountChange,
  };
};
