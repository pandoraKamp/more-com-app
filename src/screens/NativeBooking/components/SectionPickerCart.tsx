import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBooking, useEventData } from '../helpers/SectionPickerContext';

import CartBottomSheet from './CartBottomSheet';
import CartSheet from './CartSheet';
import { FlyingSeatsLayer } from './FlyingSeatDot';

/**
 * SectionPicker's cart: the bar at the bottom, the seat dots flying into its bag,
 * and the cart sheet it opens. Rendered in that order (bottom to top), so dots fly
 * over the bar and the open sheet covers both.
 */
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

  return (
    <>
      {seatOverview || floorplan ? (
        <View style={styles.barWrap} pointerEvents="box-none">
          <CartBottomSheet
            totalQty={seatCount}
            totalPrice={totalPrice}
            currencySymbol={currencySymbol}
            onSubmit={onSubmit}
            reserving={reserving}
            disabled={reserving || seatCount === 0}
            insetBottom={insets.bottom}
            onPress={seatCount > 0 ? handleOpenCart : undefined}
            pulseKey={flyToBag.bagPulseKey}
            onBagLayout={flyToBag.handleBagLayout}
          />
        </View>
      ) : null}

      <FlyingSeatsLayer flights={flyToBag.flights} onArrive={flyToBag.handleFlightArrive} />

      <CartSheet
        visible={isCartOpen}
        cartSheetH={cartSheetH}
        seats={cartSeats}
        offers={floorplanOffers}
        currencySymbol={currencySymbol}
        onClose={handleCloseCart}
        onRemoveSeat={handleRemoveSeat}
        onDeleteAll={handleDeleteAll}
        discountOverrides={discountOverrides}
        onDiscountChange={handleDiscountChange}
      />
    </>
  );
};

const styles = StyleSheet.create({
  barWrap: { position: 'absolute', bottom: 0, left: 0, right: 0 },
});

export default SectionPickerCart;
