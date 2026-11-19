import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBooking, useEventData } from '../helpers/SectionPickerContext';
import { useDelayedFlag } from '../helpers/useDelayedFlag';

import CartBottomSheet from './CartBottomSheet';
import CartSheet from './CartSheet';
import { FlyingSeatsLayer } from './FlyingSeatDot';

/**
 * SectionPicker's cart: the bar at the bottom, the seat dots flying into its bag,
 * and the cart sheet it opens. Rendered in that order (bottom to top), so dots fly
 * over the bar and the open sheet covers both.
 */
// CartSheet's close animation is 220ms.
const CART_CLOSE_MS = 240;

const SectionPickerCart: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { currencySymbol, reserving, floorplan, seatOverview, floorplanOffers } = useEventData();
  const {
    selectedSeatIds,
    totalPrice,
    cartSeats,
    cartSheetH,
    isCartOpen,
    handleOpenCart,
    handleCloseCart,
    handleRemoveSeat,
    handleDeleteAll,
    discountOverrides,
    handleDiscountChange,
    onSubmit,
    flyToBag,
  } = useBooking();
  const seatCount = selectedSeatIds.size;
  // Measured bar height: the real height depends on button/text size per device,
  // so the estimated cartSheetH (78 + inset) can leave a gap above the bar.
  const [barH, setBarH] = useState<number | undefined>(undefined);
  // The cart sheet is only mounted while open (and while its close animation
  // runs): closed, it re-rendered its whole seat list on every SectionPicker update.
  const cartMounted = useDelayedFlag(isCartOpen, { offDelayMs: CART_CLOSE_MS });

  return (
    <>
      {seatOverview || floorplan ? (
        <View
          style={styles.barWrap}
          pointerEvents="box-none"
          onLayout={(e) => setBarH(e.nativeEvent.layout.height)}
        >
          <CartBottomSheet
            totalQty={seatCount}
            totalPrice={totalPrice}
            currencySymbol={currencySymbol}
            onSubmit={onSubmit}
            reserving={reserving}
            disabled={reserving || seatCount === 0}
            insetBottom={insets.bottom}
            onPress={seatCount > 0 ? handleOpenCart : undefined}
            pulse={flyToBag.pulse}
            onBagLayout={flyToBag.handleBagLayout}
          />
        </View>
      ) : null}

      <FlyingSeatsLayer flyToBag={flyToBag} />

      {cartMounted ? (
      <CartSheet
        visible={isCartOpen}
        cartSheetH={barH ?? cartSheetH}
        seats={cartSeats}
        offers={floorplanOffers}
        currencySymbol={currencySymbol}
        onClose={handleCloseCart}
        onRemoveSeat={handleRemoveSeat}
        onDeleteAll={handleDeleteAll}
        discountOverrides={discountOverrides}
        onDiscountChange={handleDiscountChange}
      />
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  barWrap: { position: 'absolute', bottom: 0, left: 0, right: 0 },
});

export default SectionPickerCart;
