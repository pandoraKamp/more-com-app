import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { useNavigation } from '@react-navigation/native';
import { useUserStore } from '@store';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { ElementRef, forwardRef } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

type SearchBoxProps = {
  searchPhrase: string;
  placeholder?: string;
  hasBackButton?: boolean;
  showldFocusOnMount?: boolean;
  setSearchPhrase: (term: string) => void;
};
const SearchBox = forwardRef<TextInput, SearchBoxProps>((props, ref) => {
  const navigation = useNavigation();
  const t = useT();
  const { searchPhrase, placeholder, hasBackButton = true, showldFocusOnMount = true, setSearchPhrase } = props;
  const { fontScale } = useUserStore();
  const clearInput = () => {
    ref?.current?.clear();
    setSearchPhrase('');
  };

  return (
    <>
      <View style={styles.header}>
        {hasBackButton ? (
          <>
            <IconButton
              size={24}
              name={'chevron-left'}
              color={Theme.colors.darkBlue[900]}
              onPress={() => navigation.goBack()}
            />
            <Spacer spacing={12} horizontal />
          </>
        ) : null}
        <View style={[styles.inputContainer, { height: fontScale * 40 }]}>
          <IconButton name="search" size={24 * fontScale} color={Theme.colors.darkBlue[900]} />
          {Platform.OS === 'ios' ? <Spacer spacing={4} horizontal /> : null}
          <View style={{ flex: 1, justifyContent: 'space-between', flexDirection: 'row' }}>
            <TextInput
              ref={ref}
              style={styles.input}
              placeholder={t(placeholder ?? 'Search anything ')}
              placeholderTextColor={Theme.colors.darkBlue[300]}
              value={searchPhrase}
              ellipsizeMode="tail"
              onChangeText={(term: string) => {
                setSearchPhrase(term);
              }}
              numberOfLines={1}
              multiline={false}
              underlineColorAndroid="transparent"
              cursorColor={Theme.colors.purple[500]}
              selectionColor={Theme.colors.purple[500]}
            />
          </View>
          {searchPhrase?.length > 0 ? (
            <IconButton name="cross" size={24} color={Theme.colors.darkBlue[300]} onPress={clearInput} />
          ) : null}
        </View>
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  inputContainer: {
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 12,
    paddingVertical: 4,
    flex: 1,
  },
  input: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    ...(Platform.OS === 'android' && {
      paddingVertical: 0,
      textAlignVertical: 'center',
      includeFontPadding: false,
    }),
  },
});

export default SearchBox;
