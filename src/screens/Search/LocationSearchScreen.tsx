import { useEffect, useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { Dimensions, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Geolocation from 'react-native-geolocation-service';

import SearchBox from './SearchBox';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { requestLocationPermission } from '../../helpers/locationPermissions';

const LocationSearchScreen = ({ onClose }) => {
  const t = useT();
  const searchInputRef = useRef<TextInput>(null);
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? top + bottom : 32;
  const [searchPhrase, setSearchPhrase] = useState<string>(null);
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    searchInputRef?.current?.focus();
  }, [searchInputRef]);

  const getUserLocation = async () => {
    try {
      Geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error) => {
          console.log(error.code, error.message);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );
    } catch (error) {
      console.log('Error getting location from Huawei HMS:', error);
    }
  };

  return (
    <View style={[{ height: screenHeight - extraHeight, paddingHorizontal: 16 }]}>
      <BottomSheetHeader title={t('Filters')} onClose={onClose} />
      <SearchBox
        ref={searchInputRef}
        searchPhrase={searchPhrase}
        setSearchPhrase={setSearchPhrase}
        placeholder={'Search location'}
        hasBackButton={false}
      />
      <Spacer spacing={16} />
      <Pressable onPress={() => requestLocationPermission(getUserLocation)} style={styles.locationContainer}>
        <MoreIcons name="gps-1" size={24} color={Theme.colors.darkBlue[900]} />
        <Text style={styles.title}>{t('Your current location')}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingLeft: 2,
  },
  locationContainer: { flexDirection: 'row', alignItems: 'center', paddingTop: 4, paddingBottom: 8 },
});

export default LocationSearchScreen;
