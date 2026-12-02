import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/colors';

interface HomeHeaderProps {
  onCreateVideo: () => void;
}

export function HomeHeader({ onCreateVideo }: HomeHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View style={styles.iconBadge}>
          <Text style={styles.iconText}>▶</Text>
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.appName} numberOfLines={1}>
            VB Music Video Maker
          </Text>
          <Text style={styles.tagline} numberOfLines={1}>
            Photo Slideshow &amp; MP4 Studio
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onCreateVideo}
        style={({ pressed }) => [
          styles.createPill,
          pressed && styles.createPillPressed,
        ]}>
        <Text style={styles.createPillText}>+ Create</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
    marginLeft: 2,
  },
  titleBlock: {
    flex: 1,
  },
  appName: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  tagline: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  createPill: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accent,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  createPillPressed: {
    opacity: 0.78,
  },
  createPillText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '700',
  },
});
