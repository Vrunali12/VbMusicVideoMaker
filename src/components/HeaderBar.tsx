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

function BackArrowIcon() {
  return (
    <View style={styles.arrowBox}>
      <View style={styles.arrowStem} />
      <View style={styles.arrowChevron} />
    </View>
  );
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
          accessibilityRole="button"
          accessibilityLabel="Back to templates"
          android_ripple={{
            color: COLORS.accentSoft,
            borderless: true,
            radius: 22,
          }}
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.backButtonPressed,
          ]}>
          <BackArrowIcon />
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
            validation.isComplete && styles.exportButtonReady,
            pressed && styles.buttonPressed,
          ]}>
          <Text
            style={[
              styles.exportText,
              validation.isComplete && styles.exportTextReady,
            ]}>
            MP4
          </Text>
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
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  brandGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginRight: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  arrowBox: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  arrowStem: {
    position: 'absolute',
    left: 3.5,
    top: 8.9,
    width: 13.5,
    height: 2.2,
    borderRadius: 1.1,
    backgroundColor: COLORS.white,
  },
  arrowChevron: {
    position: 'absolute',
    left: 4.5,
    top: 5.5,
    width: 9,
    height: 9,
    borderLeftWidth: 2.2,
    borderBottomWidth: 2.2,
    borderColor: COLORS.white,
    borderBottomLeftRadius: 1.5,
    transform: [{ rotate: '45deg' }],
  },
  titleBlock: {
    flex: 1,
    justifyContent: 'center',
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
  exportButtonReady: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  buttonPressed: {
    opacity: 0.78,
  },
  exportText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  exportTextReady: {
    color: '#071B0E',
    fontWeight: '800',
  },
});
