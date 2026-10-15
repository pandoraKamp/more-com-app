import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Theme } from '@theme';
import { useEventDetailsStore } from '@store';
import EventDatesPanel from './EventDatesPanel';
import type { MappedEventDate } from '../../api/getEventDetails';
import { NATIVE_BOOKING_ROUTES } from '../../constants/routes';

type Props = {
  navigation: any;
};

const EventDatesScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const content = useEventDetailsStore((s) => s.content);

  const onDateSelected = (date: MappedEventDate) =>
    navigation.navigate(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date });

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={8}>
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
      </View>
      <EventDatesPanel onDateSelected={onDateSelected} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.grey?.[600],
    backgroundColor: Theme.colors.white,
  },
  backBtn: { padding: 4, marginRight: 8 },
  backArrow: { fontSize: 28, color: Theme.colors.darkBlue[700], lineHeight: 32 },
  headerInfo: { flex: 1 },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.darkBlue[800],
  },
  headerSubtitle: {
    fontSize: 12,
    color: Theme.colors.darkBlue[500],
    marginTop: 2,
  },
});

export default EventDatesScreen;
