import React, { useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';

import CustomField from '@components/fields/CustomField';

type Props = {
  label: string;
  value: number;
  /** Shown right after the value, e.g. "35€". */
  currency: string;
  /** Called with the typed whole number on blur / submit. The caller clamps it. */
  onCommit: (value: number) => void;
  /** Use BottomSheetTextInput, so the keyboard doesn't cover the field inside a bottom sheet. */
  inBottomSheet?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * A whole-number price input. Shows "35€" at rest and just the digits while
 * editing; the edit is committed on blur or submit, and an empty entry is dropped.
 */
const PriceField: React.FC<Props> = ({ label, value, currency, onCommit, inBottomSheet, style }) => {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft == null) return;
    const n = parseInt(draft, 10);
    setDraft(null);
    if (!Number.isNaN(n)) onCommit(n);
  };

  return (
    <CustomField
      style={style}
      label={label}
      placeholder={label}
      value={draft ?? `${value}${currency}`}
      onFocus={() => setDraft(String(value))}
      onChangeText={(text) => setDraft(text.replace(/\D/g, ''))}
      onBlur={commit}
      onSubmitEditing={commit}
      keyboardType="number-pad"
      returnKeyType="done"
      InputComponent={inBottomSheet ? BottomSheetTextInput : undefined}
    />
  );
};

export default PriceField;
