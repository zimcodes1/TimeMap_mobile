import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

interface AuthFloatProps {
  children: React.ReactNode;
  delay?: number;
  range?: number;
}

/**
 * One-shot float-in animation: slides up from `range` px and fades in.
 * Stagger via `delay`. No infinite loop.
 */
export const AuthFloat: React.FC<AuthFloatProps> = ({
  children,
  delay = 0,
  range = 20,
}) => {
  const translateY = useRef(new Animated.Value(range)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    translateY.setValue(range);
    opacity.setValue(0);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 460,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 520,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, range, opacity, translateY]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
};
