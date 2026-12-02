import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/colors';

interface HeroCreateCardProps {
  onStartCreating: () => void;
}

export function HeroCreateCard({ onStartCreating }: HeroCreateCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.glowOrbPrimary} />
      <View style={styles.glowOrbSecondary} />

      <View style={styles.topRow}>
        <View style={styles.pill}>
          <Text style={styles.pillText}>OFFLINE STUDIO</Text>
        </View>
        <View style={styles.miniFrames}>
          <View style={[styles.miniFrame, styles.miniFrameLeft]} />
          <View style={[styles.miniFrame, styles.miniFrameCenter]} />
          <View style={[styles.miniFrame, styles.miniFrameRight]} />
        </View>
      </View>

      <Text style={styles.headline}>Create Your Music Video</Text>
      <Text style={styles.description}>
        Combine your gallery photos with transitions, effects, timing, and
        music into a shareable MP4 video.
      </Text>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={onStartCreating}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.buttonPressed,
          ]}>
          <Text style={styles.primaryButtonText}>+ Start Creating Video</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 18,
  },
  glowOrbPrimary: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 61, 110, 0.16)',
  },
  glowOrbSecondary: {
    position: 'absolute',
    bottom: -45,
    left: -25,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(124, 92, 255, 0.14)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pill: {
    backgroundColor: COLORS.secondarySoft,
    borderWidth: 1,
    borderColor: COLORS.secondaryAccent,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  miniFrames: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniFrame: {
    width: 22,
    height: 28,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  miniFrameLeft: {
    backgroundColor: 'rgba(124, 92, 255, 0.45)',
    transform: [{ rotate: '-10deg' }],
    marginRight: -6,
  },
  miniFrameCenter: {
    backgroundColor: 'rgba(255, 61, 110, 0.55)',
    zIndex: 2,
  },
  miniFrameRight: {
    backgroundColor: 'rgba(245, 158, 11, 0.45)',
    transform: [{ rotate: '10deg' }],
    marginLeft: -6,
  },
  headline: {
    color: COLORS.textPrimary,
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: 0.2,
    marginBottom: 6,
  },
  description: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.85,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
