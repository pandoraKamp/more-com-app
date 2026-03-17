import React from 'react';
import { StyleSheet, View } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import Spacer from '@components/Spacer';
import ItemCarousel from '@components/ItemCarousel';
import TicketTitle from './TicketTitle';
import TicketCard from './TicketCard';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';

const TicketCarousel = ({ tickets, isLoading }: { tickets: OrderTicket[]; isLoading: boolean }) => {
  const [currentTicket, setCurrentTicket] = React.useState(1);
  const keyExtractor = (item: OrderTicket, index: number) => `ticket-${index}-${item.barcode}`;
  const hasBothCanceledAndActive =
    tickets.some((t) => t.status === ORDER_STATUS.CANCELLED) &&
    tickets.some((t) => t.status === ORDER_STATUS.COMPLETED);
  const renderTicket = (ticket: OrderTicket) => (
    <TicketCard ticket={ticket} hasBothCanceledAndActive={hasBothCanceledAndActive} />
  );

  if (isLoading) {
    return (
      <View style={{ paddingHorizontal: 16 }}>
        <SkeletonContent
          containerStyle={[{ flex: 1 }]}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'title', width: 124, height: 24, borderRadius: 4, marginBottom: 16 }]}
        />
        <View style={styles.container}>
          <View style={styles.simpleRow}>
            <SkeletonContent
              containerStyle={{ left: 0 }}
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[{ key: 'image', width: 84, height: 84, borderRadius: 4 }]}
            />
            <Spacer spacing={8} horizontal />
            <View>
              <SkeletonContent
                containerStyle={{ left: 0 }}
                isLoading={true}
                boneColor={Theme.colors.grey[600]}
                layout={[{ key: 'title', width: 176, height: 16, borderRadius: 4 }]}
              />
              <View style={{ flexGrow: 1 }} />
              <SkeletonContent
                containerStyle={{ left: 0 }}
                isLoading={true}
                boneColor={Theme.colors.grey[600]}
                layout={[{ key: 'subtitle1', width: 176, height: 16, borderRadius: 4 }]}
              />
              <Spacer spacing={4} />
              <SkeletonContent
                containerStyle={{ left: 0 }}
                isLoading={true}
                boneColor={Theme.colors.grey[600]}
                layout={[{ key: 'subtitle2', width: 176, height: 16, borderRadius: 4 }]}
              />
            </View>
          </View>
          <Spacer spacing={16} />
          <SkeletonContent
            containerStyle={{ left: 0 }}
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[
              { key: 'label1', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
              { key: 'label2', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
              { key: 'label3', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
              { key: 'label4', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
            ]}
          />
        </View>
      </View>
    );
  }

  // If not loading, but no tickets, return null to avoid rendering empty carousel
  if (!tickets || tickets.length === 0) {
    return null;
  }

  // Render HeaderComponent here, because if tickets is empty, totalTickets should be 0.
  // And it will be rendered conditionally above.
  const HeaderComponent = <TicketTitle totalTickets={tickets.length} currentTicket={currentTicket} />;

  return (
    <ItemCarousel
      data={tickets}
      renderItem={renderTicket}
      keyExtractor={keyExtractor}
      HeaderComponent={HeaderComponent}
      showDots={tickets.length > 1}
      onIndexChange={(index) => setCurrentTicket(index + 1)}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: Theme.colors.white,
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default TicketCarousel;
