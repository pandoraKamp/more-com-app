import { useT } from '@transifex/react';
import { useRef, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useReservationStore } from '@store';

import Spacer from '@components/Spacer';
import ReservationProductCard, { CARD_WIDTH } from './ReservationProductCard';

import { Theme } from '@theme';
import { IconButton } from '@components/buttons';

const ReservationProducts = () => {
  const t = useT();
  const allProducts = useReservationStore((s) => s.products);
  const products = allProducts.filter((p) => !p.isPerTicket);
  const currency = useReservationStore((s) => s.currency);
  const flatListRef = useRef<FlatList>(null);
  const [toolTipVisible, setTooltipVisible] = useState(false);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
  const infoButtonRef = useRef<View>(null);

  const onPressInfo = () => {
    if (!toolTipVisible && infoButtonRef.current) {
      infoButtonRef.current.measureInWindow((x, y, _w, h) => {
        setTooltipPos({ top: y + h + 4, left: x });
        setTooltipVisible(true);
      });
    } else {
      setTooltipVisible(false);
    }
  };

  if (products.length === 0) return null;

  return (
    <View>
      <Spacer spacing={24} />
      <View style={styles.header}>
        <View style={styles.row}>
          <Text style={styles.title}>{t('Products')}</Text>
          <Spacer spacing={4} horizontal />
          <View ref={infoButtonRef} collapsable={false}>
            <IconButton name={'info_fullfil'} size={28} color={Theme.colors.grey[900]} onPress={onPressInfo} />
          </View>
          <Modal
            visible={toolTipVisible}
            transparent
            animationType="none"
            onRequestClose={() => setTooltipVisible(false)}
          >
            <Pressable style={styles.tooltipOverlay} onPress={() => setTooltipVisible(false)}>
              <View style={[styles.tooltipAnchor, { top: tooltipPos.top, left: tooltipPos.left }]}>
                <View style={styles.tooltipBox}>
                  <Text style={styles.tooltipText}>
                    {t('Products in your order are not reserved until checkout is completed.')}
                  </Text>
                </View>
              </View>
            </Pressable>
          </Modal>
        </View>
        <Spacer spacing={2} />
        <Text style={styles.subtitle}>{t('Upgrade your experience with exclusive products.')}</Text>
      </View>
      <Spacer spacing={16} />
      <FlatList
        ref={flatListRef}
        data={products}
        renderItem={({ item }) => <ReservationProductCard item={item} currency={currency} />}
        keyExtractor={(product) => product.id.toString()}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + 16}
        snapToAlignment="start"
        ListHeaderComponent={<Spacer spacing={16} horizontal />}
        ListFooterComponent={<Spacer spacing={16} horizontal />}
        ItemSeparatorComponent={() => <Spacer spacing={16} horizontal />}
        bounces={products.length > 1}
      />
    </View>
  );
};

export default ReservationProducts;

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  tooltipOverlay: {
    flex: 1,
  },
  tooltipAnchor: {
    position: 'absolute',
  },
  tooltipBox: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
    width: 210,
    shadowColor: Theme.colors.grey[900],
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  tooltipText: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
});
