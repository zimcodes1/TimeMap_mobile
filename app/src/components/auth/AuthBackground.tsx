import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { colors } from '@/theme/colors';
import Logo from '@/components/common/Logo';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Dark green that sits on the primary green background
const LOGO_COLOR = '#0a5c3a';

/**
 * Auth background: full-screen primary-green with the TimeMap logo
 * rendered very large, low-opacity, overflowing from the right edge.
 */
export const AuthBackground: React.FC = () => (
  <View style={styles.root}>
    <View style={styles.logoWrap} pointerEvents="none">
      <Logo size={SCREEN_WIDTH * 1.1} color={LOGO_COLOR} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.primary,
    overflow: 'hidden',
  },
  logoWrap: {
    position: 'absolute',
    opacity: 0.18,
    right: -SCREEN_WIDTH * 0.45,
    top: -SCREEN_WIDTH * 0.15,
  },
});
