import { Dispatch, SetStateAction, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Dayjs } from 'dayjs';

import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';

type CustomCalendarHeaderProps = {
  visibleMonth: Dayjs;
  setVisibleMonth: Dispatch<SetStateAction<Dayjs>>;
};
const CustomCalendarHeader = (props: CustomCalendarHeaderProps) => {
  const { visibleMonth, setVisibleMonth } = props;
  const days = useMemo(() => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], []);

  return (
    <>
      <View style={styles.row}>
        <Text style={[styles.label, { fontFamily: Theme.fonts.fontFamily.semibold }]}>
          {visibleMonth.format('MMMM YYYY')}
        </Text>
        <View style={styles.row}>
          <IconButton
            name={'chevron-left'}
            size={24}
            onPress={() => setVisibleMonth((d) => d.subtract(1, 'month'))}
            color={Theme.colors.darkBlue[900]}
          />
          <Spacer spacing={8} horizontal />
          <IconButton
            name={'chevron-right'}
            size={24}
            onPress={() => setVisibleMonth((d) => d.add(1, 'month'))}
            color={Theme.colors.darkBlue[900]}
          />
        </View>
      </View>
      <Spacer spacing={8} />
      <View style={[styles.row, styles.day]}>
        {days.map((day: string) => (
          <Text key={day}>{day}</Text>
        ))}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  label: {
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    includeFontPadding: false,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingLeft: 8,
  },
  day: { paddingRight: 8, paddingVertical: 4 },
});

export default CustomCalendarHeader;
