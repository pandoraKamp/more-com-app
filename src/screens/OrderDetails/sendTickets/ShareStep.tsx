import { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import Clipboard from '@react-native-clipboard/clipboard';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { refreshShareStatus } from './useShareStatus';

import { Theme } from '@theme';
import { OrderDetailsToastTypes } from '../../../constants/toast';
import { createEmailShare, createLinkShare, ShareApiError } from '../../../api/ticketShares';
import { checkShareEmail, emailErrorFor, systemConfirmsCopy } from '../../../helpers/ticketShareRules';

type BusyKind = 'email' | 'link';
type FieldError = 'empty' | 'invalid' | 'own';

interface ShareStepProps {
  contentId: string;
  ticketIds: string[];
  onClose: () => void;
}

interface BusyLock {
  busy: BusyKind | null;
  start: (kind: BusyKind) => boolean;
  release: () => void;
}

// Handoff rule 11: every snackbar of this flow stays 3.2 s.
const SUCCESS_TOAST = { ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS], visibilityTime: 3200 };

/** One action at a time; the ref closes the gap before a re-render disables the buttons. */
const useBusyLock = (): BusyLock => {
  const lock = useRef<BusyKind | null>(null);
  const [busy, setBusy] = useState<BusyKind | null>(null);
  const start = (kind: BusyKind) => {
    if (lock.current) return false;
    lock.current = kind;
    setBusy(kind);
    return true;
  };
  const release = () => {
    lock.current = null;
    setBusy(null);
  };
  return { busy, start, release };
};

/** Validates, sends the email share and maps the server's email rejections onto the field. */
const useEmailShare = ({ contentId, ticketIds, onClose }: ShareStepProps, lock: BusyLock) => {
  const t = useT();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<FieldError | null>(null);
  const [failed, setFailed] = useState(false);

  const submit = async () => {
    if (!lock.start('email')) return;
    const checked = checkShareEmail(email);
    setFailed(false);
    setFieldError(null);
    if (checked.result !== 'ok') {
      lock.release();
      setFieldError(checked.result);
      return;
    }
    try {
      await createEmailShare(contentId, ticketIds, checked.email);
    } catch (error) {
      lock.release();
      const kind = emailErrorFor(error instanceof ShareApiError ? error.code : null);
      if (kind === 'generic') setFailed(true);
      else setFieldError(kind);
      return;
    }
    // The lock stays until the sheet closes: every send counts against the share limits (handoff rule 8).
    onClose();
    Toast.show({ ...SUCCESS_TOAST, text1: t('Tickets shared. We’ve let them know.') });
    refreshShareStatus(contentId);
  };

  return { email, setEmail, fieldError, failed, submit };
};

/** Creates a link share and copies it; a copied link changes no label, so nothing is refreshed. */
const useLinkShare = ({ contentId, ticketIds, onClose }: ShareStepProps, lock: BusyLock) => {
  const t = useT();
  const [failed, setFailed] = useState(false);

  const copy = async () => {
    if (!lock.start('link')) return;
    setFailed(false);
    let url: string;
    try {
      url = await createLinkShare(contentId, ticketIds);
    } catch {
      lock.release();
      setFailed(true);
      return;
    }
    Clipboard.setString(url);
    if (!systemConfirmsCopy(Platform.OS, Platform.Version)) {
      Toast.show({ ...SUCCESS_TOAST, text1: t('Link copied.') });
    }
    onClose();
  };

  return { failed, copy };
};

const useFieldMessage = (error: FieldError | null): string | null => {
  const t = useT();
  if (error === 'empty') return t('Enter an email address.');
  if (error === 'invalid') return t('Enter a valid email address.');
  if (error === 'own') return t('You can’t share tickets with yourself.');
  return null;
};

interface EmailFieldProps {
  value: string;
  error: string | null;
  onChangeText: (value: string) => void;
  onSubmit: () => void;
}

/** A gorhom text input (the sheet lifts it above the keyboard) dressed like CustomField. */
const EmailField = ({ value, error, onChangeText, onSubmit }: EmailFieldProps) => {
  const t = useT();
  const [isFocused, setIsFocused] = useState(false);
  const showLabel = isFocused || value !== '';
  const stateStyle = error ? styles.inputError : isFocused ? styles.inputFocused : null;
  const labelStyle = error ? styles.labelError : isFocused ? styles.labelFocused : null;
  return (
    <View>
      <View style={[styles.inputBox, stateStyle]}>
        <BottomSheetTextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onSubmitEditing={onSubmit}
          placeholder={showLabel ? undefined : t('Email')}
          placeholderTextColor={error ? Theme.colors.red[500] : Theme.colors.darkBlue[300]}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          textContentType="emailAddress"
          returnKeyType="send"
          cursorColor={Theme.colors.purple[500]}
          selectionColor={Theme.colors.purple[500]}
          style={styles.input}
        />
      </View>
      {showLabel ? <Text style={[styles.floatingLabel, labelStyle]}>{t('Email')}</Text> : null}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
};

const ShareIntro = ({ count }: { count: number }) => {
  const t = useT();
  return (
    <Text style={styles.intro}>
      {t('You’re sharing')}{' '}
      <Text style={styles.introBold}>{count === 1 ? t('1 ticket') : t('{count} tickets', { count })}</Text>
      {'. '}
      {count === 1
        ? t('It stays in your order, and you can cancel the share at any time.')
        : t('They stay in your order, and you can cancel the share at any time.')}
    </Text>
  );
};

const OrDivider = () => {
  const t = useT();
  return (
    <View style={styles.orRow}>
      <View style={styles.orLine} />
      <Text style={styles.orText}>{t('or')}</Text>
      <View style={styles.orLine} />
    </View>
  );
};

interface BlockProps extends ShareStepProps {
  lock: BusyLock;
}

const EmailBlock = ({ lock, ...props }: BlockProps) => {
  const t = useT();
  const emailShare = useEmailShare(props, lock);
  const fieldMessage = useFieldMessage(emailShare.fieldError);
  return (
    <>
      <Text style={styles.blockTitle}>{t('Send by email')}</Text>
      <Spacer spacing={4} />
      <Text style={styles.blockText}>{t('They’ll get an email to sign in and accept the tickets.')}</Text>
      <Spacer spacing={16} />
      <View style={styles.emailRow}>
        <View style={styles.fieldColumn}>
          <EmailField
            value={emailShare.email}
            error={fieldMessage}
            onChangeText={emailShare.setEmail}
            onSubmit={emailShare.submit}
          />
        </View>
        <Spacer spacing={8} horizontal />
        <PrimaryButton
          primaryLabel={t('Share')}
          onPress={emailShare.submit}
          isDisabled={lock.busy !== null}
          isLoading={lock.busy === 'email'}
          containerStyle={styles.shareButton}
          fitContent
        />
      </View>
      {emailShare.failed ? (
        <Text style={styles.genericError}>{t('Something went wrong. Please try again.')}</Text>
      ) : null}
    </>
  );
};

const LinkBlock = ({ lock, ...props }: BlockProps) => {
  const t = useT();
  const linkShare = useLinkShare(props, lock);
  return (
    <>
      <Text style={styles.blockTitle}>{t('Copy link')}</Text>
      <Spacer spacing={4} />
      <Text style={styles.blockText}>
        {t('Copy the link and send it to anyone. The ticket goes to the first account that accepts it.')}
      </Text>
      <Spacer spacing={16} />
      <SecondaryButton
        label={t('Copy link')}
        onPress={linkShare.copy}
        isDisabled={lock.busy !== null}
        isLoading={lock.busy === 'link'}
        outline
      />
      {linkShare.failed ? (
        <Text style={styles.genericError}>{t('Something went wrong. Please try again.')}</Text>
      ) : null}
    </>
  );
};

/** Step 3: send the selected tickets by email, or copy a link anyone can accept. */
const ShareStep = (props: ShareStepProps) => {
  const lock = useBusyLock();
  return (
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.scrollView}>
      <ShareIntro count={props.ticketIds.length} />
      <Spacer spacing={24} />
      <EmailBlock {...props} lock={lock} />
      <OrDivider />
      <LinkBlock {...props} lock={lock} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flexGrow: 0,
    flexShrink: 1,
  },
  intro: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  introBold: {
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
  blockTitle: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  blockText: {
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 8,
  },
  fieldColumn: {
    flex: 1,
  },
  inputBox: {
    height: 48,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.darkBlue[300],
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.white,
  },
  inputFocused: {
    borderColor: Theme.colors.purple[500],
  },
  inputError: {
    borderColor: Theme.colors.red[500],
  },
  input: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingTop: 0,
    paddingBottom: 0,
  },
  floatingLabel: {
    position: 'absolute',
    top: -10,
    left: 10,
    paddingHorizontal: 2,
    backgroundColor: Theme.colors.white,
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: 12,
  },
  labelFocused: {
    color: Theme.colors.purple[500],
  },
  labelError: {
    color: Theme.colors.red[500],
  },
  fieldError: {
    marginTop: 4,
    color: Theme.colors.red[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.overline,
  },
  shareButton: {
    height: 48,
    alignItems: 'center',
  },
  genericError: {
    marginTop: 8,
    color: Theme.colors.red[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: Theme.colors.grey[500],
  },
  orText: {
    marginHorizontal: 16,
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default ShareStep;
