import { getCount } from '@api';
import { useNotificationsStore } from '@store';
import { useMutation } from '@tanstack/react-query';

const useGetNotificationCount = () => {
  const { setUnreadNotifications } = useNotificationsStore();
  const { mutate: getNotificationsCount } = useMutation({
    mutationFn: getCount,
    onSuccess: (result: any) => {
      setUnreadNotifications(result?.unreadCount);
    },
    onError: () => {},
  });

  return { getNotificationsCount };
};
export default useGetNotificationCount;
