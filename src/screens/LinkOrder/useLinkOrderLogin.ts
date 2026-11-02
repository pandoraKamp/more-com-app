import { useEffect, useRef, useState } from 'react';

import { useAuthStore } from '@store';
import { BottomSheetRef } from '@components/BottomSheet';

export const useLinkOrderLogin = (hasOrderSettled: boolean) => {
  const loginRef = useRef<BottomSheetRef>(null);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const login = useAuthStore((s) => s.login);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loginRef.current?.hide();
    } else if (hasOrderSettled) {
      loginRef.current?.show();
    }
  }, [isAuthenticated, hasOrderSettled]);

  const handleLogin = async () => {
    loginRef.current?.hide();
    setIsLoggingIn(true);
    const loginResult = await login();
    if (!loginResult) {
      loginRef.current?.show();
    }
    setIsLoggingIn(false);
  };

  const showLogin = () => loginRef.current?.show();

  return { loginRef, isAuthenticated, isLoggingIn, handleLogin, showLogin };
};
