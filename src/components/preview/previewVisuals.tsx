import React from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { COLORS } from '../../theme/colors';
import { AspectRatio, EffectType, TransitionType } from '../../types/project';
import { TextAnimationType, TextOverlayStyle } from '../../types/template';

export const ASPECT_RATIO_VALUES: Record<AspectRatio, number> = {
  '9:16': 9 / 16,
  '16:9': 16 / 9,
  '1:1': 1,
};

export function getOverlayFontStyle(styleType: TextOverlayStyle) {
  switch (styleType) {
    case 'cinematicSerif':
      return {
        fontFamily: Platform.OS === 'android' ? 'serif' : 'Georgia',
        fontWeight: '600' as const,
        letterSpacing: 1.4,
      };
    case 'neonGlow':
      return {
        fontWeight: '900' as const,
        letterSpacing: 1.1,
        textShadowColor: '#00E5FF',
        textShadowRadius: 10,
      };
    case 'minimalTag':
      return {
        fontWeight: '700' as const,
        letterSpacing: 2.0,
      };
    case 'festivePop':
      return {
        fontWeight: '900' as const,
        letterSpacing: 0.6,
        textShadowColor: 'rgba(255, 61, 110, 0.85)',
        textShadowRadius: 8,
      };
    case 'boldReel':
    default:
      return {
        fontWeight: '900' as const,
        letterSpacing: 0.4,
      };
  }
}

export function getTransitionAnimatedStyle(
  transition: TransitionType,
  anim: Animated.Value,
) {
  switch (transition) {
    case 'fade':
      return {
        opacity: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.18, 1],
        }),
        transform: [],
      };
    case 'slideLeft':
      return {
        opacity: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.35, 1],
        }),
        transform: [
          {
            translateX: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [65, 0],
            }),
          },
        ],
      };
    case 'slideUp':
      return {
        opacity: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.35, 1],
        }),
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [55, 0],
            }),
          },
        ],
      };
    case 'zoomIn':
      return {
        opacity: 1,
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.85, 1.04],
            }),
          },
        ],
      };
    case 'zoomOut':
      return {
        opacity: 1,
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [1.18, 1.0],
            }),
          },
        ],
      };
    case 'smoothMotion':
      return {
        opacity: 1,
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [1.0, 1.07],
            }),
          },
          {
            translateX: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [-8, 8],
            }),
          },
        ],
      };
    case 'blur':
      return {
        opacity: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.4, 1],
        }),
        transform: [
          {
            scale: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [1.06, 1.0],
            }),
          },
        ],
      };
    case 'wipe':
      return {
        opacity: 1,
        transform: [
          {
            scaleX: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.72, 1],
            }),
          },
        ],
      };
    case 'flash':
    case 'none':
    default:
      return { opacity: 1, transform: [] };
  }
}

export function getTextEntranceStyle(
  animation: TextAnimationType,
  localProgress: number,
) {
  const entrance = Math.min(1, Math.max(0, localProgress / 0.25));
  switch (animation) {
    case 'popIn':
      return {
        opacity: entrance,
        transform: [{ scale: 0.8 + 0.2 * entrance }],
      };
    case 'slideIn':
      return {
        opacity: entrance,
        transform: [{ translateX: (1 - entrance) * 28 }],
      };
    case 'fadeUp':
      return {
        opacity: entrance,
        transform: [{ translateY: (1 - entrance) * 14 }],
      };
    case 'typeReveal':
    default:
      return {
        opacity: entrance,
        transform: [],
      };
  }
}

export function EffectOverlayLayer({ effect }: { effect: EffectType }) {
  switch (effect) {
    case 'cinematic':
      return (
        <View pointerEvents="none" style={styles.effectLayer}>
          <View style={styles.cinematicTint} />
          <View style={styles.letterboxTop} />
          <View style={styles.letterboxBottom} />
        </View>
      );
    case 'glow':
      return <View pointerEvents="none" style={styles.glowOverlay} />;
    case 'lightLeak':
      return (
        <View pointerEvents="none" style={styles.effectLayer}>
          <View style={styles.lightLeakTopLeft} />
          <View style={styles.lightLeakBottomRight} />
        </View>
      );
    case 'vintage':
      return <View pointerEvents="none" style={styles.vintageOverlay} />;
    case 'flash':
      return <View pointerEvents="none" style={styles.flashEffectOverlay} />;
    case 'warm':
      return <View pointerEvents="none" style={styles.warmOverlay} />;
    case 'cool':
      return <View pointerEvents="none" style={styles.coolOverlay} />;
    case 'bw':
      return <View pointerEvents="none" style={styles.bwOverlay} />;
    case 'vibrant':
      return <View pointerEvents="none" style={styles.vibrantOverlay} />;
    case 'none':
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  effectLayer: {
    position: 'absolute',
    inset: 0,
  },
  cinematicTint: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(14, 165, 233, 0.08)',
  },
  letterboxTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '8%',
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
  },
  letterboxBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '8%',
    backgroundColor: 'rgba(0, 0, 0, 0.88)',
  },
  glowOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(253, 224, 71, 0.13)',
    borderWidth: 6,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  lightLeakTopLeft: {
    position: 'absolute',
    top: -30,
    left: -30,
    width: '65%',
    height: '50%',
    borderRadius: 160,
    backgroundColor: 'rgba(251, 113, 133, 0.24)',
  },
  lightLeakBottomRight: {
    position: 'absolute',
    bottom: -30,
    right: -30,
    width: '55%',
    height: '42%',
    borderRadius: 140,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  vintageOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(180, 115, 55, 0.22)',
    borderWidth: 10,
    borderColor: 'rgba(28, 16, 8, 0.35)',
  },
  flashEffectOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  warmOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(249, 115, 22, 0.18)',
  },
  coolOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
  },
  bwOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(24, 28, 36, 0.44)',
  },
  vibrantOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(236, 72, 153, 0.14)',
  },
  minimalTagPill: {
    backgroundColor: COLORS.black,
  },
});
