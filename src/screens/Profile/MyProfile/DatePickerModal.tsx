import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import DatePicker from 'react-native-date-picker';
import { useT } from '@transifex/react';

import { parseDate } from '../helpers/formUtils';

export default function DatePickerModal({
  isVisible,
  selected,
  onSelect,
  onDismiss,
}: {
  isVisible: boolean;
  selected?: Date;
  onSelect: (date: Date) => void;
  onDismiss: () => void;
}) {
  const [date, setDate] = useState(parseDate(selected) ?? new Date());
  const [modalVisible, setModalVisible] = useState(false);
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(300)).current;
  const t = useT();

  useEffect(() => {
    if (isVisible) {
      setModalVisible(true);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 300,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setModalVisible(false);
      });
    }
  }, [isVisible, backdropOpacity, slideAnim]);

  const onDone = useCallback(() => {
    onSelect(date);
    onDismiss();
  }, [date, onSelect, onDismiss]);

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} />
        </Animated.View>
        <Animated.View style={[styles.content, { transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.header}>
            <Pressable onPress={onDismiss}>
              <Text>{t('Cancel')}</Text>
            </Pressable>
            <Pressable onPress={onDone}>
              <Text>{t('Done')}</Text>
            </Pressable>
          </View>
          <View style={styles.pickerContainer}>
            <DatePicker
              date={date}
              onDateChange={setDate}
              mode="date"
              maximumDate={new Date()}
              minimumDate={new Date('1940-01-01')}
              style={{ height: 200 }}
              theme="light"
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  content: {
    backgroundColor: 'white',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  header: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomColor: 'lightgray',
    borderBottomWidth: 1,
  },
  pickerContainer: {
    alignItems: 'center',
    paddingBottom: 20,
  },
});
