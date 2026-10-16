import React, { forwardRef, useState, useEffect } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform, Keyboard } from 'react-native';
import { useT } from '@transifex/react';
import InAppReview from 'react-native-in-app-review';
import { getFirestore, collection, addDoc, serverTimestamp } from '@react-native-firebase/firestore';
import { getVersion, getBuildNumber, getSystemVersion } from 'react-native-device-info';
import FastImage from 'react-native-fast-image';

import { useOrdersStore, useUserStore } from '@store';
import { logEvent } from '../../helpers/analyticsHelper';
import useRemoteConfig from '../../hooks/useRemoteConfig';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import PrimaryButton from '@components/buttons/PrimaryButton';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Step = 'rating' | 'comment' | 'thankyou';

type Props = {
  onDone: () => void;
  onSkip: () => void;
};

const like = require('../../../assets/images/Like.png');
const dislike = require('../../../assets/images/Dislike.png');
const check = require('../../../assets/images/check.png');

const AppFeedbackSheet = forwardRef<BottomSheetRef, Props>((props, ref) => {
  const { onDone, onSkip } = props;
  const t = useT();
  const { isInAppReviewCommentEnabled } = useRemoteConfig();
  const orderDetails = useOrdersStore((state) => state.orderDetails);
  const user = useUserStore((state) => state.user);
  const [step, setStep] = useState<Step>('rating');
  const [comment, setComment] = useState('');
  const [likePressed, setLikePressed] = useState(false);
  const [dislikePressed, setDislikePressed] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (e) => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const resetState = () => {
    setStep('rating');
    setComment('');
    setLikePressed(false);
    setDislikePressed(false);
  };

  const handleLike = () => {
    logEvent('app_feedback_like');
    InAppReview.RequestInAppReview()
      .then(() => {
        setStep('thankyou');
      })
      .catch(() => {
        setStep('thankyou');
      });
  };

  const handleDislike = () => {
    logEvent('app_feedback_dislike');
    if (isInAppReviewCommentEnabled()) {
      setStep('comment');
    } else {
      setStep('thankyou');
    }
  };

  const handleCommentSubmit = () => {
    const db = getFirestore();
    addDoc(collection(db, 'app_feedback'), {
      comment: comment.trim().slice(0, 1000),
      order_id: orderDetails?.id ?? null,
      user_id: user?.id ?? null,
      app_version: getVersion(),
      build_number: getBuildNumber(),
      platform: Platform.OS,
      os_version: getSystemVersion(),
      created_at: serverTimestamp(),
    }).catch(() => {
      // non-blocking — don't prevent the thank-you step
    });
    logEvent('app_feedback_dislike_submit');
    setStep('thankyou');
  };

  const handleSkip = () => {
    logEvent('app_feedback_skip');
    resetState();
    onSkip();
  };

  const handleDone = () => {
    resetState();
    onDone();
  };

  const handleSheetClose = () => {
    // The sheet can be dismissed by backdrop tap.
    // Treat it the same as skip from rating, done from others.
    if (step === 'rating') {
      onSkip();
    } else {
      onDone();
    }
    resetState();
  };

  const renderRatingStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>{t('Rate your experience!')}</Text>
      <Spacer spacing={4} />
      <Text style={styles.subtitle}>{t('Enjoying the app? Share your feedback.')}</Text>
      <Spacer spacing={24} />
      <View style={styles.cardsRow}>
        <Pressable onPressIn={() => setLikePressed(true)} onPressOut={() => setLikePressed(false)} onPress={handleLike}>
          <FastImage source={like} style={{ width: 64, height: 87 }} />
        </Pressable>
        <Spacer spacing={54} horizontal />
        <Pressable
          onPressIn={() => setDislikePressed(true)}
          onPressOut={() => setDislikePressed(false)}
          onPress={handleDislike}
        >
          <FastImage source={dislike} style={{ width: 64, height: 87 }} />
        </Pressable>
      </View>
      <Spacer spacing={24} />
      <SecondaryButton label={t('Maybe later')} onPress={handleSkip} />
    </View>
  );

  const renderCommentStep = () => (
    <Pressable style={styles.stepContainer} onPress={Keyboard.dismiss}>
      <Text style={styles.title}>{t('Your opinion matters!')}</Text>
      <Spacer spacing={8} />
      <Text style={styles.subtitle}>{t('Share your feedback and help us improve.')}</Text>
      <Spacer spacing={20} />
      <TextInput
        style={styles.textArea}
        multiline
        value={comment}
        onChangeText={setComment}
        placeholder={t('Can you tell us more? (optional)')}
        placeholderTextColor={Theme.colors.grey[700]}
        cursorColor={Theme.colors.purple[500]}
        selectionColor={Theme.colors.purple[500]}
        textAlignVertical="top"
        maxLength={300}
      />
      <Spacer spacing={8} />
      <Text style={styles.characterCount}>{`${comment?.length}/300`}</Text>
      <Spacer spacing={20} />
      <PrimaryButton primaryLabel={t('Submit')} onPress={handleCommentSubmit} />
      <Spacer spacing={12} />
      <SecondaryButton label={t('Cancel')} onPress={handleDone} outline />
      {keyboardHeight > 0 && <View style={{ height: keyboardHeight - 160 }} />}
    </Pressable>
  );

  const renderThankyouStep = () => (
    <View style={[styles.stepContainer, {alignItems: 'center'}]}>
      <FastImage style={styles.image} source={check} />
      <Spacer spacing={16} />
      <Text style={styles.title}>{t('Thank you for your feedback!')}</Text>
      <Spacer spacing={32} />
      <PrimaryButton primaryLabel={t('Close')} onPress={handleDone} />
    </View>
  );

  return (
    <BottomSheet ref={ref} onClose={handleSheetClose}>
      {step === 'rating' && renderRatingStep()}
      {step === 'comment' && renderCommentStep()}
      {step === 'thankyou' && renderThankyouStep()}
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  stepContainer: {
    width: '100%',
  },
  title: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center'
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  characterCount: {
    textAlign: 'right',
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  cardsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  textArea: {
    width: '100%',
    height: 184,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    backgroundColor: Theme.colors.grey[300],
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    textAlignVertical: 'top',
  },
  image: { width: 84, height: 84 },
});

export default AppFeedbackSheet;
