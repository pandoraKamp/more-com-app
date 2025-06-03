import { StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';

type SheetItemProps = {
  item: string;
  isSelected: boolean;
  hasButton: boolean;
  onToggle: () => void;
  onPress: () => void;
};

const SheetItem = (props: SheetItemProps) => {
  const { item, isSelected, hasButton = true, onToggle, onPress } = props;
  return (
    <View style={styles.row} key={item}>
      <View style={styles.row} key={item}>
        <IconButton
          name={isSelected ? 'checkbox-true' : 'checkbox-false'}
          size={24}
          onPress={onToggle}
          color={Theme.colors.purple[500]}
        />
        <Spacer spacing={13} horizontal />
        <Text style={styles.label}>{item}</Text>
      </View>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>
        {hasButton ? (
          <IconButton name={'chevron-right'} size={24} onPress={onPress} color={Theme.colors.darkBlue[900]} />
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default SheetItem;
