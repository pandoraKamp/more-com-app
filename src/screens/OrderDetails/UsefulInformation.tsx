import { useEffect } from 'react';
import { useT } from '@transifex/react';
import { useQuery } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';

import { useOrdersStore } from '@store';
import { getEventProperties } from '@api';
import { mapEventProperties } from '../../mappings/getOrderDetails';

import UsefulInformationContent from '@components/UsefulInformationContent';
import UsefulInformationSkeleton from './UsefulInformationSkeleton';
import VenueMapWebView from './VenueMapWebView';
import DrawerContent from './DrawerContent';

import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const UsefulInformation = ({ onClose }: { onClose: () => void }) => {
  const t = useT();
  const orderDetails = useOrdersStore()?.orderDetails;
  const eventProperties = useOrdersStore()?.eventProperties;
  const setEventProperties = useOrdersStore((state) => state.setEventProperties);

  const { isLoading, data, isError } = useQuery({
    queryKey: ['eventProperties', orderDetails?.eventId],
    queryFn: () => {
      if (!orderDetails?.eventId) {
        throw new Error('No event ID');
      }
      return getEventProperties(orderDetails.eventId);
    },
    select: mapEventProperties,
    enabled: !!orderDetails?.eventId && !eventProperties,
    retry: 2,
  });

  useEffect(() => {
    if (data) setEventProperties(data);
  }, [data]);

  useEffect(() => {
    if (isError) {
      onClose();
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  }, [isError]);

  if (!eventProperties || isLoading) {
    return <UsefulInformationSkeleton />;
  }

  return (
    <DrawerContent title={t('Useful Information')}>
      <UsefulInformationContent eventProperties={eventProperties} VenueMap={VenueMapWebView} />
    </DrawerContent>
  );
};

export default UsefulInformation;
