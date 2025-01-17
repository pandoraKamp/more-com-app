import { Image, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import PrimaryButton from '@components/buttons/PrimaryButton';

const SearchEmptyState = () => {

  return (
    <View style={styles.container}>
      <Image
        source={require('../../../assets/images/background.png')}
        style={[StyleSheet.absoluteFillObject, styles.image]}
        resizeMode="cover"
      />
      <View style={styles.content}>
        <View style={styles.textContainer}>
          <Text style={styles.title}>There are no events in Germany at the moment.</Text>
          <Text style={styles.subtitle}>Select one of the available countries to find events. </Text>
        </View>
        <Spacer spacing={21} />
        <PrimaryButton primaryLabel={'Choose country'} onPress={() => {}} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: { width: '100%' },
  content: {
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: Theme.colors.grey[1000],
    borderWidth: 1,
    height: 253,
    width: 358,
    borderRadius: 16,
    padding: 19,
  },
  textContainer: {
    width: 258,
    height: 120,
    justifyContent: 'space-between',
  },
  title: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body1,
  },
});

export default SearchEmptyState;
