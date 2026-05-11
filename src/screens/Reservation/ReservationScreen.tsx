import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export type ReservationScreenParams = {
  reservationId: string;
  eventId: string;
  sourceStack: 'home' | 'search' | 'orders';
};

const ReservationScreen = ({ route }: any) => {
  const { reservationId } = route.params as ReservationScreenParams;

  return (
    <View style={styles.container}>
      <Text style={styles.text}>ReservationScreen — {reservationId}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 16,
  },
});

export default ReservationScreen;
