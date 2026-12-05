import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/colors';
import { VideoTemplate } from '../../types/template';
import {
  formatTransitionLabel,
  getTemplateSummary,
} from '../../utils/templateUtils';

interface TemplateCardProps {
  template: VideoTemplate;
  cardWidth: number;
  isFavorite?: boolean;
  onPress: (template: VideoTemplate) => void;
  onToggleFavorite?: (templateId: string) => void;
}

export function TemplateCard({
  template,
  cardWidth,
  isFavorite = false,
  onPress,
  onToggleFavorite,
}: TemplateCardProps) {
  const summary = getTemplateSummary(template);
  const leadTransition = summary.uniqueTransitions[0] ?? 'fade';

  return (
    <View style={[styles.card, { width: cardWidth }]}>
      <Pressable
        onPress={() => onPress(template)}
        style={({ pressed }) => [pressed && styles.cardPressed]}>
        <View style={styles.thumbnailWrapper}>
          <Image
            source={template.thumbnail}
            style={styles.thumbnailImage}
            resizeMode="cover"
          />
          <View style={styles.scrim} />

          <View style={styles.topRow}>
            <View
              style={[
                styles.badgePill,
                { borderColor: template.accentColor },
              ]}>
              <Text style={styles.badgeText} numberOfLines={1}>
                {template.badgeText}
              </Text>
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
          <View style={styles.metaRow}>
            <Text
              style={[styles.categoryText, { color: template.accentColor }]}
              numberOfLines={1}>
              {template.category}
            </Text>
            <Text style={styles.dot}>·</Text>
            <Text style={styles.styleText} numberOfLines={1}>
              {formatTransitionLabel(leadTransition)}
            </Text>
          </View>
          <Text style={styles.musicHint} numberOfLines={1}>
            ♪ {template.defaultMusic.recommendedCategory} ·{' '}
            {template.defaultMusic.title}
          </Text>
        </View>
      </Pressable>

      {onToggleFavorite ? (
        <Pressable
          onPress={() => onToggleFavorite(template.id)}
          hitSlop={6}
          accessibilityLabel={
            isFavorite ? 'Remove from favorites' : 'Add to favorites'
          }
          style={({ pressed }) => [
            styles.favBtn,
            isFavorite && styles.favBtnActive,
            pressed && styles.favBtnPressed,
          ]}>
          <Text style={[styles.favIcon, isFavorite && styles.favIconActive]}>
            {isFavorite ? '♥' : '♡'}
          </Text>
        </Pressable>
      ) : null}
    </View>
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
    position: 'relative',
  },
  cardPressed: {
    opacity: 0.9,
  },
  thumbnailWrapper: {
    height: 178,
    position: 'relative',
    backgroundColor: COLORS.surfaceElevated,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  scrim: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(8, 10, 18, 0.24)',
  },
  topRow: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badgePill: {
    backgroundColor: 'rgba(11, 13, 18, 0.82)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
    flexShrink: 1,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  ratioPill: {
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ratioText: {
    color: COLORS.textPrimary,
    fontSize: 9,
    fontWeight: '700',
  },
  favBtn: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(11, 13, 18, 0.76)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  favBtnActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  favBtnPressed: {
    opacity: 0.75,
  },
  favIcon: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  favIconActive: {
    color: COLORS.accent,
  },
  centerOverlay: {
    position: 'absolute',
    top: 38,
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
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 9,
    paddingVertical: 6,
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
  },
  slotSummaryText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  info: {
    padding: 10,
    gap: 4,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
    flexShrink: 1,
  },
  dot: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  styleText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    flexShrink: 1,
  },
  musicHint: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
});
