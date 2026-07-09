import { Pressable, StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { useT } from '@transifex/react';

type SheetItemProps = {
  item: string;
  isSelected: boolean;
  hasButton: boolean;
  onToggle: () => void;
  onPress?: () => void;
};

const SheetItem = (props: SheetItemProps) => {
  const { item, isSelected, hasButton = true, onToggle, onPress } = props;
  const t = useT();

  return (
    <View style={styles.row} key={item}>
      <Pressable style={styles.row} key={item} onPress={onToggle} hitSlop={{ top: 4, bottom: 4 }}>
        <MoreIcons
          name={isSelected ? 'checkbox-true' : 'checkbox-false'}
          size={24}
          color={isSelected ? Theme.colors.purple[500] : Theme.colors.grey[600]}
        />
        <Spacer spacing={13} horizontal />
        <Text style={styles.label} numberOfLines={2}>
          {t(item)}
        </Text>
      </Pressable>
      {hasButton ? (
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Pressable hitSlop={{ left: 16, right: 16 }} onPress={onPress}>
            <MoreIcons name={'chevron-bold'} size={24} color={Theme.colors.darkBlue[900]} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    flex: 1,
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default SheetItem;
