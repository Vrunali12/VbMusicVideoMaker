import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/colors';
import { VideoTemplate } from '../../types/template';
import {
  formatEffectLabel,
  formatTransitionLabel,
  getTemplateSummary,
} from '../../utils/templateUtils';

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
  const summary = getTemplateSummary(template);
  const leadTransition = summary.uniqueTransitions[0] ?? 'fade';
  const leadEffect = summary.uniqueEffects[0] ?? 'none';

  return (
    <Pressable
      onPress={() => onPress(template)}
      style={({ pressed }) => [
        styles.card,
        { width: cardWidth },
        pressed && styles.cardPressed,
      ]}>
      <View style={styles.thumbnailWrapper}>
        <Image
          source={template.thumbnail}
          style={styles.thumbnailImage}
          resizeMode="cover"
        />

        <View style={styles.topRow}>
          <View
            style={[
              styles.badgePill,
              { borderColor: template.accentColor },
            ]}>
            <Text style={styles.badgeText}>{template.badgeText}</Text>
          </View>
          <View style={styles.ratioPill}>
            <Text style={styles.ratioText}>{template.aspectRatio}</Text>
          </View>
        </View>

        <View style={styles.centerOverlay}>
          <Text style={styles.sampleHeadline} numberOfLines={2}>
            {template.headlineSample}
          </Text>
          <View style={styles.playCircle}>
            <Text style={styles.playIcon}>▶</Text>
          </View>
        </View>

        <View style={styles.bottomBar}>
          <Text style={styles.slotSummaryText} numberOfLines={1}>
            {summary.slotLabel} · {summary.totalDurationSec}s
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

        <View style={styles.tagsRow}>
          <Text style={[styles.categoryText, { color: template.accentColor }]}>
            {template.category}
          </Text>
          <Text style={styles.styleText} numberOfLines={1}>
            {formatTransitionLabel(leadTransition)} ·{' '}
            {formatEffectLabel(leadEffect)}
          </Text>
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
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  thumbnailWrapper: {
    height: 184,
    position: 'relative',
    backgroundColor: COLORS.surfaceElevated,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  topRow: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgePill: {
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  ratioPill: {
    backgroundColor: 'rgba(11, 13, 18, 0.72)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ratioText: {
    color: COLORS.textPrimary,
    fontSize: 9,
    fontWeight: '700',
  },
  centerOverlay: {
    position: 'absolute',
    top: 36,
    bottom: 34,
    left: 10,
    right: 10,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  sampleHeadline: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 0.4,
    textShadowColor: 'rgba(0, 0, 0, 0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  playCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    color: COLORS.black,
    fontSize: 11,
    fontWeight: '900',
    marginLeft: 2,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    backgroundColor: 'rgba(11, 13, 18, 0.8)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignItems: 'center',
  },
  slotSummaryText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  info: {
    padding: 11,
    gap: 4,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 15,
    minHeight: 30,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 6,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '800',
  },
  styleText: {
    flex: 1,
    textAlign: 'right',
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
});
