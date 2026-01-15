import SecondaryButton from '@components/buttons/SecondaryButton';
import { useOrdersStore } from '@store';
import { useT } from '@transifex/react';
import { addToCalendar } from '@utils/orderDetailsHelpers';

const CalendarButton = () => {
  const t = useT();
  const orderDetails = useOrdersStore()?.orderDetails;
  
  return <SecondaryButton label={t('Add event to Calendar')} onPress={() => addToCalendar(orderDetails)} />;
};

export default CalendarButton;
