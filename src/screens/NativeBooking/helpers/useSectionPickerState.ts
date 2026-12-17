import { useCallback, useMemo, useState, useRef } from 'react';
import { Animated as RNAnimated } from 'react-native';

import type { SeatOverview } from '../../../utils/tellerParser';
import { autoSelectSeats } from './floorplanHelper';
import { pickSeatsForFilters } from './seatFilters';
import { findOrphanSeats } from './orphanSeats';
import type { CartEntry, SeatFilters } from '../../../store/useSectionPickerStore';
import type { SeatFlyRequest } from '../components/SeatGrid';
import { useStableCallback } from './useStableCallback';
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
  /** Floorplan venues: a cart spanning sections (see useSectionPickerStore). */
  sharedCart?: SharedCart;
  /** Most tickets one order may hold (availability.maxTicketsPerOrder), across every section. */
  maxQuantity: number;
};

/**
 * The cart across a floorplan's sections. When given, the cart's seats, total and
 * discount choices come from here instead of this screen's own seat map.
 */
export type SharedCart = {
  entries: Record<number, CartEntry>;
  discountOverrides: Record<number, Discount>;
  onDiscountChange: (seatId: number, discount: Discount) => void;
};

// First-time estimate of the collapsed list (drag strip + "Sections · From X" row),
// until the collapsed header has been measured once.
const COLLAPSED_LIST_ROW_H = 60;
// SnapDrawer chrome above the sticky header: 1px top border + 24px drag zone.
const DRAWER_TOP_CHROME = 25;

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
  sharedCart,
  maxQuantity,
}: Params) => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  // seatId → Discount override chosen by user in DiscountSheet
  const [localDiscountOverrides, setDiscountOverrides] = useState<Record<number, Discount>>({});
  const discountOverrides = sharedCart?.discountOverrides ?? localDiscountOverrides;
  const [selectedOffer, setSelectedOffer] = useState<SectionOffer | null>(initialSelectedOffer ?? null);
  const [detailNaturalH, setDetailNaturalH] = useState<number | undefined>(undefined);
  const [quantity, setQuantity] = useState(2);
  const [isDetailCollapsed, setIsDetailCollapsed] = useState(false);
  const [isListCollapsed, setIsListCollapsed] = useState(false);
  // Measured height of the collapsed list header ("Sections · From X").
  const [collapsedListHeaderH, setCollapsedListHeaderH] = useState<number | undefined>(undefined);
  // Seats auto-picked by "Find my seats", for SeatGrid to fly to the bag.
  const [flyRequest, setFlyRequest] = useState<SeatFlyRequest | null>(null);
  // Bumped to show the "seat left empty" tooltip (for 3s, see OrphanSeatTooltip).
  const [orphanTooltipNonce, setOrphanTooltipNonce] = useState(0);

  const drawerHeightAnim = useRef(new RNAnimated.Value(0)).current;
  const snapDrawerRef = useRef<SnapDrawerHandle>(null);

  // CartBottomSheet fixed height: matches minHeight: 78 + insetBottom in CartBottomSheet
  const cartSheetH = 78 + insetBottom;

  const minPrice =
    offers.length > 0 ? Math.min(...offers.flatMap((o) => o.zoneSection.discounts.map((d) => d.price))) : null;

  // The order cap counts the whole cart (with a shared cart, other sections' seats too).
  // Once it's reached, no seat can be added — only removed.
  const remainingQty = Math.max(0, maxQuantity - selectedSeatIds.size);
  const isAtMaxQuantity = remainingQty === 0;
  const maxQty = Math.max(1, Math.min(selectedOffer?.zoneSection.availableSeats ?? 10, remainingQty));
  // The chosen quantity is kept as a preference, but never shown or used above
  // what the selected section has left (e.g. 1 seat left → stepper shows 1, not 2).
  const clampedQuantity = Math.max(1, Math.min(quantity, maxQty));

  const selectedZoneSeats =
    selectedOffer && seatOverview
      ? seatOverview.seats.filter((s) => s.zoneId === selectedOffer.zone.id && selectedSeatIds.has(s.seatId))
      : [];

  const totalPrice = sharedCart
    ? [...selectedSeatIds].reduce((sum, seatId) => {
        const entry = sharedCart.entries[seatId];
        if (!entry) return sum;
        return sum + (discountOverrides[seatId] ?? entry.offer.discount).price;
      }, 0)
    : seatOverview
    ? seatOverview.seats
        .filter((s) => selectedSeatIds.has(s.seatId))
        .reduce((sum, s) => {
          const offer = floorplanOffers.find((o) => o.zone.id === s.zoneId);
          const effectiveDiscount = discountOverrides[s.seatId] ?? offer?.discount;
          return sum + (effectiveDiscount?.price ?? 0);
        }, 0)
    : 0;

  const cartSeats = sharedCart
    ? [...selectedSeatIds].flatMap((seatId) => (sharedCart.entries[seatId] ? [sharedCart.entries[seatId].seat] : []))
    : seatOverview
    ? seatOverview.seats.filter((s) => selectedSeatIds.has(s.seatId))
    : [];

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
  // The collapsed list is the "Sections · From X" row above the cart bar. Sized from
  // its measured height: a fixed estimate left a strip on some devices (fonts,
  // text size) through which the first list row showed.
  const collapsedListTargetH =
    (collapsedListHeaderH !== undefined ? DRAWER_TOP_CHROME + collapsedListHeaderH : COLLAPSED_LIST_ROW_H) +
    cartSheetH;
  const handleCollapsedListHeaderLayout = useCallback((h: number) => {
    setCollapsedListHeaderH((prev) => (prev !== undefined && Math.abs(prev - h) < 1 ? prev : h));
  }, []);

  // Start the animation first, then switch content — no waiting on a re-measure.
  const collapseDetail = () => {
    snapDrawerRef.current?.animateTo(collapsedDetailTargetH);
    setIsDetailCollapsed(true);
  };
  const collapseList = (afterCollapse?: () => void) => {
    snapDrawerRef.current?.animateTo(collapsedListTargetH);
    // Defer state updates until after the animation so the JS thread is free.
    setTimeout(() => {
      setIsListCollapsed(true);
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

  // ─── Seats left empty ────────────────────────────────────────────────────
  // A single free seat the selection strands in the current zone. While any exist the
  // seat is marked on the grid and the user can't leave the section (Map is disabled).
  const selectedZoneId = selectedOffer?.zone.id ?? null;
  const orphanSeatIds = useMemo(
    () => new Set(findOrphanSeats(seatOverview, selectedSeatIds, selectedZoneId)),
    [seatOverview, selectedSeatIds, selectedZoneId],
  );
  const hasOrphanSeats = orphanSeatIds.size > 0;
  const showOrphanTooltip = useCallback(() => setOrphanTooltipNonce((n) => n + 1), []);

  const onSeatToggleImpl = (seatId: number) => {
    if (isAtMaxQuantity && !selectedSeatIds.has(seatId)) return;
    // A manual tap that strands a new seat shows the tooltip (without saying which seat).
    const next = new Set(selectedSeatIds);
    next.has(seatId) ? next.delete(seatId) : next.add(seatId);
    const createsOrphan = findOrphanSeats(seatOverview, next, selectedZoneId).some((id) => !orphanSeatIds.has(id));
    if (createsOrphan) showOrphanTooltip();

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
  const onSeatToggle = useStableCallback(onSeatToggleImpl);

  /** The `quantity` seats "Select seats" would add in the current zone. No state change. */
  const pickSeatsToAdd = (): number[] => {
    if (!selectedOffer || !seatOverview || isAtMaxQuantity) return [];
    const zoneId = selectedOffer.zone.id;
    const currentZoneSelected = new Set(
      seatOverview.seats.filter((s) => s.zoneId === zoneId && selectedSeatIds.has(s.seatId)).map((s) => s.seatId),
    );
    return autoSelectSeats(seatOverview, zoneId, clampedQuantity, currentZoneSelected);
  };

  const addSeats = (seatIds: number[]) => {
    if (seatIds.length === 0) return;
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      seatIds.forEach((id) => next.add(id));
      return next;
    });
  };

  /**
   * "Find my seats": replaces the selection with the seats picked for `filters`
   * (see pickSeatsForFilters) and flies a dot from each to the bag.
   * Returns false (selection untouched) when no seats match.
   */
  const applySeatFilters = (filters: SeatFilters): boolean => {
    if (!seatOverview) return false;
    // Picked seats replace this section's: only other sections' seats count against the cap
    const here = new Set(seatOverview.seats.map((s) => s.seatId));
    const elsewhere = sharedCart ? [...selectedSeatIds].filter((id) => !here.has(id)).length : 0;
    // Capped by asking for fewer seats, not by trimming the result: a trimmed block
    // could leave a single seat stranded, which the orphan-seat check then flags.
    const allowed = Math.max(0, maxQuantity - elsewhere);
    const picked = pickSeatsForFilters(
      seatOverview,
      floorplanOffers,
      { ...filters, quantity: Math.min(filters.quantity, allowed) },
      selectedOffer,
    );
    if (picked.length === 0) return false;

    setQuantity(filters.quantity);
    if (selectedOffer) {
      const zoneId = seatOverview.seats.find((s) => s.seatId === picked[0])?.zoneId;
      if (zoneId != null && zoneId !== selectedOffer.zone.id) {
        const sectionCode = selectedOffer.section.sectionCode;
        const offer = floorplanOffers.find((o) => o.zone.id === zoneId && o.section.sectionCode === sectionCode);
        if (offer) handleSelectOffer(offer);
      }
      if (!isDetailCollapsed) collapseDetail();
    }
    setFlyRequest({ id: Date.now(), seatIds: picked });
    if (sharedCart) {
      // Replace only this section's seats: the shared cart may hold other sections' too
      setSelectedSeatIds((prev) => new Set([...[...prev].filter((id) => !here.has(id)), ...picked]));
    } else {
      setSelectedSeatIds(new Set(picked));
    }
    if (!selectedOffer) collapseList();
    return true;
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
    // With a section open (e.g. its seat grid), stay on its detail view: only the
    // seats are cleared, not the navigation.
    if (selectedOffer) {
      setIsDetailCollapsed(false);
      snapDrawerRef.current?.restore();
      return;
    }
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
    if (sharedCart) sharedCart.onDiscountChange(seatId, discount);
    else setDiscountOverrides((prev) => ({ ...prev, [seatId]: discount }));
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
    handleCollapsedListHeaderLayout,
    handleSwipeCollapse,
    handleSwipeExpand,
    quantity: clampedQuantity,
    setQuantity,
    isDetailCollapsed,
    isListCollapsed,
    drawerHeightAnim,
    snapDrawerRef,
    // computed
    cartSheetH,
    minPrice,
    maxQty,
    maxQuantity,
    isAtMaxQuantity,
    selectedZoneSeats,
    totalPrice,
    cartSeats,
    // handlers
    onSeatToggle,
    pickSeatsToAdd,
    addSeats,
    applySeatFilters,
    flyRequest,
    orphanSeatIds,
    hasOrphanSeats,
    orphanTooltipNonce,
    showOrphanTooltip,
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
