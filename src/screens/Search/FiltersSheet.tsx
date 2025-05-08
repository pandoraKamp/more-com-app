import { forwardRef, useState } from 'react';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { Dimensions, Platform, StyleSheet, View } from 'react-native';
import dayjs from 'dayjs';

import Spacer from '@components/Spacer';
import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import FiltersExpandable from './FiltersExpandable';
import { PrimaryButton } from '@components/buttons';

import FilterCalendar from './FilterCalendar';

const FiltersSheet = forwardRef<ActionSheetRef>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? 100 + top + bottom : 32;
  const [range, setRange] = useState<{ startDate?: string; endDate?: string }>({});
  const delectedDates = range.startDate
    ? !range.endDate
      ? `${dayjs(range.startDate).format('D MMM YYYY')}`
      : `${dayjs(range.startDate).format('D MMM YYYY')}-${dayjs(range.endDate).format('D MMM YYYY')}`
    : null;

    return (
    <ActionSheet
      ref={ref}
      gestureEnabled
      indicatorStyle={styles.indicator}
      onClose={onDismiss}
      containerStyle={styles.container}
    >
      <View style={[{ height: screenHeight - extraHeight, paddingHorizontal: 16 }]}>
        <BottomSheetHeader title={t('Filters')} />
        <FiltersExpandable label={t('When')} selectedValue={delectedDates} defaultValue={'Anytime'}>
          <FilterCalendar range={range} setRange={setRange} />
        </FiltersExpandable>
        <Spacer spacing={8} />
        <FiltersExpandable label={t('Where')} selectedValue={null} defaultValue={'Anywhere'}></FiltersExpandable>
        <Spacer spacing={8} />
        <FiltersExpandable label={t('Facilities')} selectedValue={null} defaultValue={'Any'}></FiltersExpandable>
        <Spacer spacing={8} />
        <FiltersExpandable label={t('Sorting')} selectedValue={null} defaultValue={'Default'}></FiltersExpandable>
      </View>
      <View style={styles.buttonContainer}>
        <PrimaryButton primaryLabel={'Search'} onPress={onDismiss} isDisabled={true} />
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  container: {
    justifyContent: 'space-between',
  },
  indicator: {
    backgroundColor: 'white',
  },
  buttonContainer: {
    paddingBottom: 32,
    paddingHorizontal: 16,
    paddingTop: 24,
  },
});

export default FiltersSheet;
