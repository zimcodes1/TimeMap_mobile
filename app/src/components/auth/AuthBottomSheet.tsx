import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Keyboard,
  Platform,
  StyleSheet,
} from 'react-native';
import { colors } from '@/theme/colors';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface AuthBottomSheetProps {
  visible: boolean;
  children: React.ReactNode;
}

/**
 * Dark bottom sheet that slides up from the bottom of the screen.
 * Implemented as a plain animated view (not a Modal) so it can be safely
 * stacked beneath feature modals (e.g. hierarchy selector sheets on register).
 * Dynamically adjusts bottom offset and maxHeight when the soft keyboard opens
 * so inner ScrollViews remain scrollable above the keyboard.
 */
export const AuthBottomSheet: React.FC<AuthBottomSheetProps> = ({
  visible,
  children,
}) => {
  const [isMounted, setIsMounted] = useState(visible);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT * 0.45)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (visible) {
      setIsMounted(true);
      slideAnim.setValue(SCREEN_HEIGHT * 0.45);
      fadeAnim.setValue(0);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (isMounted) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT * 0.45,
          duration: 240,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start(() => setIsMounted(false));
    }
  }, [visible, isMounted, fadeAnim, slideAnim]);

  if (!isMounted) return null;

  const isKeyboardOpen = keyboardHeight > 0;
  const dynamicMaxHeight = isKeyboardOpen
    ? Math.max(240, SCREEN_HEIGHT - keyboardHeight - 44)
    : SCREEN_HEIGHT * 0.94;

  return (
    <Animated.View
      style={[
        styles.sheet,
        {
          bottom: keyboardHeight,
          maxHeight: dynamicMaxHeight,
          paddingBottom: isKeyboardOpen ? 12 : 34,
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingBottom: 34,
    maxHeight: SCREEN_HEIGHT * 0.94,
    width: '100%',
  },
});
