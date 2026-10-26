import { Dispatch, SetStateAction, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Dayjs } from 'dayjs';

import { useUserStore } from '@store';

import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

import { Theme } from '@theme';

type CustomCalendarHeaderProps = {
  showDivider?: boolean;
  visibleMonth: Dayjs;
  setVisibleMonth: Dispatch<SetStateAction<Dayjs>>;
};
const CustomCalendarHeader = (props: CustomCalendarHeaderProps) => {
  const { showDivider = false, visibleMonth, setVisibleMonth } = props;
  const { selectedLanguage } = useUserStore();

  // Generate localized day names using dayjs
  const days = useMemo(() => {
    const localizedDays = [];
    // Start from Monday (dayjs weekday 1)
    for (let i = 1; i <= 7; i++) {
      const dayIndex = i === 7 ? 0 : i; // Sunday should be 0
      localizedDays.push(visibleMonth.locale(selectedLanguage.code).day(dayIndex).format('ddd'));
    }
    return localizedDays;
  }, [selectedLanguage.code, visibleMonth]);

  return (
    <>
      <View style={styles.row}>
        <Text style={[styles.label, { fontFamily: Theme.fonts.fontFamily.semibold }]}>
          {visibleMonth.locale(selectedLanguage.code).format('MMMM YYYY')}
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
      {showDivider ? <Divider color={Theme.colors.grey[600]} /> : null}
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
