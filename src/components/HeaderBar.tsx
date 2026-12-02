import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

interface HeaderBarProps {
  photoCount: number;
  totalDurationSec: number;
  templateTitle?: string;
  onBack?: () => void;
  onPressExport: () => void;
}

export function HeaderBar({
  photoCount,
  totalDurationSec,
  templateTitle,
  onBack,
  onPressExport,
}: HeaderBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.brandGroup}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            hitSlop={8}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.exportButtonPressed,
            ]}>
            <Text style={styles.backButtonText}>←</Text>
          </Pressable>
        ) : (
          <View style={styles.logoDot} />
        )}
        <View>
          <Text style={styles.title} numberOfLines={1}>
            {templateTitle ? templateTitle : 'VB Video Maker'}
          </Text>
          <Text style={styles.subtitle}>
            {photoCount === 0
              ? 'No photos selected'
              : `${photoCount} ${photoCount === 1 ? 'photo' : 'photos'} · ${totalDurationSec.toFixed(1)}s`}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onPressExport}
        style={({ pressed }) => [
          styles.exportButton,
          photoCount === 0 && styles.exportButtonMuted,
          pressed && styles.exportButtonPressed,
        ]}>
        <Text style={styles.exportText}>Export MP4</Text>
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  brandGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginRight: 10,
  },
  backButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  logoDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.accent,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  exportButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  exportButtonMuted: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exportButtonPressed: {
    opacity: 0.8,
  },
  exportText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
});
