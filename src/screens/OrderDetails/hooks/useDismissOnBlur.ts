import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

/**
 * Dismisses an open sheet when its screen loses focus. Gorhom draws sheets at the app root, so without this a sheet
 * stays over the next screen (a share link opened while Send tickets is open). Only an open sheet is dismissed:
 * dismissing one that is not presented leaves it "dismissing", and its next present() then renders nothing.
 */
export const useDismissOnBlur = (ref: RefObject<BottomSheetModalMethods | null>, isOpen: boolean): void => {
  const isOpenRef = useRef(isOpen);
  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);
  useFocusEffect(
    useCallback(
      () => () => {
        if (isOpenRef.current) ref.current?.dismiss();
      },
      [ref],
    ),
  );
};
