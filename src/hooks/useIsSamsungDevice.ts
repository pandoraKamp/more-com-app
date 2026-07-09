import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';

const useIsSamsungDevice = () => {
  const [isSamsungDevice, setIsSamsungDevice] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'android') {
      DeviceInfo.getManufacturer().then((manufacturer) => {
        setIsSamsungDevice(manufacturer.toLowerCase().includes('samsung'));
      });
    }
  }, []);

  return isSamsungDevice;
};

export default useIsSamsungDevice;
