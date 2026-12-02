import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/colors';
import { VideoTemplate } from '../../types/template';

interface TemplatePreviewModalProps {
  template: VideoTemplate | null;
  onClose: () => void;
  onUseTemplate: (template: VideoTemplate) => void;
}

export function TemplatePreviewModal({
  template,
  onClose,
  onUseTemplate,
}: TemplatePreviewModalProps) {
  if (!template) {
    return null;
  }

  const totalSec = Math.round(
    template.recommendedPhotos * template.defaultDurationSec,
  );

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View
            style={[
              styles.banner,
              { backgroundColor: template.secondaryColor },
            ]}>
            <View
              style={[
                styles.bannerGlow,
                { backgroundColor: template.accentColor },
              ]}
            />
            <Text style={styles.bannerGlyph}>{template.glyph}</Text>
            <Text style={styles.bannerCategory}>{template.category}</Text>
          </View>

          <Text style={styles.title}>{template.title}</Text>
          <Text style={styles.subtitle}>{template.subtitle}</Text>

          <View style={styles.specsGrid}>
            <View style={styles.specBox}>
              <Text style={styles.specLabel}>Photos</Text>
              <Text style={styles.specValue}>{template.recommendedPhotos}</Text>
            </View>
            <View style={styles.specBox}>
              <Text style={styles.specLabel}>Duration</Text>
              <Text style={styles.specValue}>{totalSec}s</Text>
            </View>
            <View style={styles.specBox}>
              <Text style={styles.specLabel}>Ratio</Text>
              <Text style={styles.specValue}>{template.aspectRatio}</Text>
            </View>
            <View style={styles.specBox}>
              <Text style={styles.specLabel}>Style</Text>
              <Text style={styles.specValue}>
                {template.transition} · {template.effect}
              </Text>
            </View>
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>

            <Pressable
              onPress={() => onUseTemplate(template)}
              style={({ pressed }) => [
                styles.useButton,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.useButtonText}>Use Template</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 10, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
  },
  banner: {
    height: 112,
    borderRadius: 14,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    position: 'relative',
  },
  bannerGlow: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    top: -40,
    right: -30,
    opacity: 0.7,
  },
  bannerGlyph: {
    fontSize: 34,
    marginBottom: 4,
  },
  bannerCategory: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  specBox: {
    width: '48%',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  specLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginBottom: 2,
  },
  specValue: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  useButton: {
    flex: 1.5,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  useButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
