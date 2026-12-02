import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/colors';
import { VideoTemplate } from '../../types/template';

interface TemplateCardProps {
  template: VideoTemplate;
  cardWidth: number;
  onPress: (template: VideoTemplate) => void;
}

export function TemplateCard({
  template,
  cardWidth,
  onPress,
}: TemplateCardProps) {
  const estimatedDuration = Math.round(
    template.recommendedPhotos * template.defaultDurationSec,
  );

  return (
    <Pressable
      onPress={() => onPress(template)}
      style={({ pressed }) => [
        styles.card,
        { width: cardWidth },
        pressed && styles.cardPressed,
      ]}>
      <View
        style={[
          styles.thumbnail,
          { backgroundColor: template.secondaryColor },
        ]}>
        <View
          style={[
            styles.thumbnailAccentBlob,
            { backgroundColor: template.accentColor },
          ]}
        />
        <View style={styles.collageCardBack} />
        <View style={styles.collageCardFront}>
          <Text style={styles.glyphText}>{template.glyph}</Text>
          <View style={styles.playPill}>
            <Text style={styles.playTriangle}>▶</Text>
          </View>
        </View>

        <View style={styles.topBadge}>
          <Text style={styles.topBadgeText}>{template.badgeText}</Text>
        </View>

        <View style={styles.bottomMeta}>
          <Text style={styles.bottomMetaText}>
            {template.recommendedPhotos} photos · {estimatedDuration}s
          </Text>
        </View>
      </View>

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {template.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={2}>
          {template.subtitle}
        </Text>

        <View style={styles.footerRow}>
          <Text style={styles.categoryLabel}>{template.category}</Text>
          <Text style={styles.ratioLabel}>{template.aspectRatio}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: 12,
  },
  cardPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.985 }],
  },
  thumbnail: {
    height: 152,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailAccentBlob: {
    position: 'absolute',
    top: -32,
    left: -24,
    width: 140,
    height: 140,
    borderRadius: 70,
    opacity: 0.72,
  },
  collageCardBack: {
    position: 'absolute',
    width: 74,
    height: 92,
    borderRadius: 12,
    backgroundColor: 'rgba(11, 13, 18, 0.38)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    transform: [{ rotate: '-9deg' }, { translateX: -12 }],
  },
  collageCardFront: {
    width: 76,
    height: 94,
    borderRadius: 12,
    backgroundColor: 'rgba(11, 13, 18, 0.62)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    transform: [{ rotate: '4deg' }],
  },
  glyphText: {
    fontSize: 24,
  },
  playPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playTriangle: {
    color: COLORS.black,
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 2,
  },
  topBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(11, 13, 18, 0.76)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  topBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  bottomMeta: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    backgroundColor: 'rgba(11, 13, 18, 0.72)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
  },
  bottomMetaText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  info: {
    padding: 11,
    gap: 5,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 15,
    minHeight: 30,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  categoryLabel: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '700',
  },
  ratioLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
});
