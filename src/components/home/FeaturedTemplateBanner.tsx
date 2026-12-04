import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/colors';
import { VideoTemplate } from '../../types/template';
import { getTemplateSummary } from '../../utils/templateUtils';

interface FeaturedTemplateBannerProps {
  template: VideoTemplate;
  onPreviewTemplate: (template: VideoTemplate) => void;
}

export function FeaturedTemplateBanner({
  template,
  onPreviewTemplate,
}: FeaturedTemplateBannerProps) {
  const summary = getTemplateSummary(template);

  return (
    <Pressable
      onPress={() => onPreviewTemplate(template)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.leftContent}>
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.trendingPill,
              { borderColor: template.accentColor },
            ]}>
            <Text style={[styles.trendingText, { color: template.accentColor }]}>
              FEATURED TEMPLATE
            </Text>
          </View>
          <Text style={styles.ratioTag}>{template.aspectRatio}</Text>
        </View>

        <Text style={styles.title} numberOfLines={1}>
          {template.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={2}>
          {template.subtitle}
        </Text>

        <Text style={styles.metaText} numberOfLines={1}>
          {summary.slotLabel} · {summary.totalDurationSec}s ·{' '}
          {template.defaultMusic.bpm} BPM
        </Text>

        <View style={styles.ctaPill}>
          <Text style={styles.ctaText}>▶ Preview &amp; Use Template</Text>
        </View>
      </View>

      <View style={styles.posterFrame}>
        <Image
          source={template.thumbnail}
          style={styles.posterImage}
          resizeMode="cover"
        />
        <View style={styles.posterOverlay}>
          <Text style={styles.posterHeadline} numberOfLines={2}>
            {template.headlineSample}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 18,
    gap: 12,
  },
  cardPressed: {
    opacity: 0.9,
  },
  leftContent: {
    flex: 1,
    gap: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trendingPill: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  trendingText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  ratioTag: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  metaText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  ctaPill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 11,
  },
  ctaText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  posterFrame: {
    width: 96,
    height: 134,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    position: 'relative',
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  posterOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(11, 13, 18, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  posterHeadline: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
