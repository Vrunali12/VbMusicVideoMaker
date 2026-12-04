import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { SlotValidationSummary } from '../utils/projectValidation';

interface HeaderBarProps {
  templateTitle: string;
  validation: SlotValidationSummary;
  onBack: () => void;
  onPressPreview: () => void;
  onPressExport: () => void;
}

export function HeaderBar({
  templateTitle,
  validation,
  onBack,
  onPressPreview,
  onPressExport,
}: HeaderBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.brandGroup}>
        <Pressable
          onPress={onBack}
          hitSlop={8}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.buttonPressed,
          ]}>
          <Text style={styles.backButtonText}>←</Text>
        </Pressable>

        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            {templateTitle}
          </Text>
          <Text
            style={[
              styles.subtitle,
              validation.isComplete && styles.subtitleReady,
            ]}
            numberOfLines={1}>
            {validation.statusLabel} · {validation.totalDurationSec}s
          </Text>
        </View>
      </View>

      <View style={styles.actionsGroup}>
        <Pressable
          onPress={onPressPreview}
          style={({ pressed }) => [
            styles.previewButton,
            !validation.isComplete && styles.previewButtonMuted,
            pressed && styles.buttonPressed,
          ]}>
          <Text
            style={[
              styles.previewText,
              !validation.isComplete && styles.previewTextMuted,
            ]}>
            ▶ Preview
          </Text>
        </Pressable>

        <Pressable
          onPress={onPressExport}
          style={({ pressed }) => [
            styles.exportButton,
            pressed && styles.buttonPressed,
          ]}>
          <Text style={styles.exportText}>MP4</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  brandGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginRight: 8,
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
  titleBlock: {
    flex: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  subtitleReady: {
    color: COLORS.success,
    fontWeight: '600',
  },
  actionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  previewButtonMuted: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  previewText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  previewTextMuted: {
    color: COLORS.accent,
  },
  exportButton: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  buttonPressed: {
    opacity: 0.78,
  },
  exportText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
});
