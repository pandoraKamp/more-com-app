import { useQuery, useMutation } from '@tanstack/react-query';

import { useUserStore } from '../store/useUserStore';
import { fetchUser, updateUser } from '../api';
import { mapUserData } from '../mappings/getUser';

import { StatusType, User } from '@types';

export function useUserData() {
  const { setUser, setFetchUserStatus, setUpdateUserStatus } = useUserStore();

  const { data: user, status: fetchUserStatus, refetch } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    staleTime: 1000 * 60 * 5,
    onSuccess: (data) => {
        console.log('edwww')
      setUser(mapUserData(data)); 
      setFetchUserStatus(StatusType.SUCCESS);
    },
    onError: () => {
      setFetchUserStatus(StatusType.ERROR);
    },
  });

  const { mutate: mutateUser, status: updateUserStatus } = useMutation({
    mutationFn: (user: Partial<User>) => updateUser(user),
    onMutate: () => {
      setUpdateUserStatus(StatusType.LOADING);
    },
    onSuccess: () => {
      setUpdateUserStatus(StatusType.SUCCESS);
      refetch(); 
    },
    onError: () => {
      setUpdateUserStatus(StatusType.ERROR);
    },
  });

  return { user, fetchUserStatus, updateUserStatus, refetch, mutateUser };
}
