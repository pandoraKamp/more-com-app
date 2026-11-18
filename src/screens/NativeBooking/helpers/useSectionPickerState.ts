import { useCallback, useState, useRef } from 'react';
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

  // Last measured height of the collapsed section-detail header. Lets a seat tap
  // start the collapse animation immediately instead of waiting for the collapsed
  // header to render and report its height (two renders + a layout pass).
  const collapsedDetailHRef = useRef<number | undefined>(undefined);
  const handleCollapsedDetailLayout = useCallback((h: number) => {
    collapsedDetailHRef.current = h;
    setDetailNaturalH(h);
  }, []);

  // ─── Collapsed states ────────────────────────────────────────────────────
  // Heights the drawer collapses to. Before the first measurement these are
  // estimates (detail: 28 content + 16 padding + 20 extra on top of the cart bar);
  // the measured height then corrects them if they differ by >4px.
  const collapsedDetailTargetH = collapsedDetailHRef.current ?? cartSheetH + 64;
  const collapsedListTargetH = listCollapsedH ?? 100 + cartSheetH;

  // Start the animation first, then switch content — no waiting on a re-measure.
  const collapseDetail = () => {
    snapDrawerRef.current?.animateTo(collapsedDetailTargetH);
    setIsDetailCollapsed(true);
  };
  const collapseList = (afterCollapse?: () => void) => {
    const targetH = collapsedListTargetH;
    snapDrawerRef.current?.animateTo(targetH);
    // Defer state updates until after the animation so the JS thread is free.
    setTimeout(() => {
      setIsListCollapsed(true);
      setListCollapsedH((prev) => prev ?? targetH);
      afterCollapse?.();
    }, 150);
  };

  // Swipe gestures from SnapDrawer (classic bottom sheet). Expanding only flips the
  // state: the drawer animates from wherever the finger released it to the new
  // natural height, so there's no restore() dip back to the collapsed height first.
  const handleSwipeCollapse = () => {
    if (selectedOffer) collapseDetail();
    else collapseList();
  };
  const handleSwipeExpand = () => {
    if (selectedOffer) setIsDetailCollapsed(false);
    else setIsListCollapsed(false);
  };

  const onSeatToggleImpl = (seatId: number) => {
    const updateSeatIds = () =>
      setSelectedSeatIds((prev) => {
        const next = new Set(prev);
        next.has(seatId) ? next.delete(seatId) : next.add(seatId);
        return next;
      });

    if (selectedOffer) {
      if (!isDetailCollapsed) collapseDetail();
      updateSeatIds();
    } else {
      collapseList(updateSeatIds);
    }
  };

  // Stable identity: SeatGrid is memoized, and a new function every render would
  // re-render every seat on every SectionPicker render.
  const onSeatToggleRef = useRef(onSeatToggleImpl);
  onSeatToggleRef.current = onSeatToggleImpl;
  const onSeatToggle = useCallback((seatId: number) => onSeatToggleRef.current(seatId), []);

  /** Auto-selects `quantity` seats in the current zone; returns how many were added. */
  const handleSelectSeats = (): number => {
    if (!selectedOffer || !seatOverview) return 0;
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
    return newIds.length;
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
    handleCollapsedDetailLayout,
    collapsedDetailTargetH,
    collapsedListTargetH,
    handleSwipeCollapse,
    handleSwipeExpand,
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
