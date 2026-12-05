import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  filterSampleMusicTracks,
  MUSIC_CATEGORIES,
  SampleMusicTrack,
} from '../../data/sampleMusic';
import { AudioPreviewPlaybackInfo } from '../../services/audioPreview';
import { COLORS } from '../../theme/colors';
import { MusicCategory, MusicTrack } from '../../types/project';
import { TemplateMusicPreset } from '../../types/template';
import { formatPlaybackTime } from '../../utils/timelineEngine';

interface MusicPanelProps {
  defaultPreset: TemplateMusicPreset;
  currentMusic: MusicTrack | null;
  previewingTrackId: string | null;
  previewInfo: AudioPreviewPlaybackInfo | null;
  onOpenLibrary: (tab: 'builtin' | 'device') => void;
  onTogglePreview: (track: SampleMusicTrack) => void;
  onToggleCurrentMusicPreview: () => void;
  onSelectTrack: (track: SampleMusicTrack) => void;
  onPickDeviceAudio: () => void;
  onChangeVolume: (volume: number) => void;
  onToggleFadeIn: () => void;
  onToggleFadeOut: () => void;
  onRemoveMusic: () => void;
  onResetDefaultMusic: () => void;
}

const VOLUME_STEPS = [0.25, 0.5, 0.75, 1.0];

export function MusicPanel({
  defaultPreset,
  currentMusic,
  previewingTrackId,
  previewInfo,
  onOpenLibrary,
  onTogglePreview,
  onToggleCurrentMusicPreview,
  onSelectTrack,
  onPickDeviceAudio,
  onChangeVolume,
  onToggleFadeIn,
  onToggleFadeOut,
  onRemoveMusic,
  onResetDefaultMusic,
}: MusicPanelProps) {
  const [quickCategory, setQuickCategory] = useState<MusicCategory>('All');
  const isDeviceTrack = currentMusic?.sourceType === 'device';
  const isCurrentPreviewing =
    currentMusic !== null && previewingTrackId === currentMusic.id;

  const filteredTracks = useMemo(
    () => filterSampleMusicTracks(quickCategory),
    [quickCategory],
  );

  return (
    <View style={styles.container}>
      <View style={styles.currentHeader}>
        <Pressable
          onPress={() => onOpenLibrary(isDeviceTrack ? 'device' : 'builtin')}
          style={styles.currentInfo}>
          <View style={styles.titleLine}>
            <Text style={styles.sectionLabel} numberOfLines={1}>
              {currentMusic ? `♪ ${currentMusic.title}` : 'No Music Selected'}
            </Text>
            {currentMusic ? (
              <View
                style={[
                  styles.sourceBadge,
                  isDeviceTrack && styles.sourceBadgeDevice,
                ]}>
                <Text
                  style={[
                    styles.sourceBadgeText,
                    isDeviceTrack && styles.sourceBadgeTextDevice,
                  ]}>
                  {isDeviceTrack
                    ? 'My Music'
                    : (currentMusic.category ?? 'Built-in')}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.subLabel} numberOfLines={1}>
            {currentMusic
              ? isDeviceTrack
                ? `${formatPlaybackTime(currentMusic.durationSec)} · ${currentMusic.artist ?? 'Custom'} · Vol ${Math.round(currentMusic.volume * 100)}%`
                : `${formatPlaybackTime(currentMusic.durationSec)} · ${currentMusic.bpm ?? defaultPreset.bpm} BPM · Rec: ${defaultPreset.recommendedCategory}`
              : `Recommended: ${defaultPreset.recommendedCategory} · Tap Library`}
          </Text>
        </Pressable>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => onOpenLibrary('builtin')}
            style={({ pressed }) => [
              styles.smallChip,
              styles.libraryBtn,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.libraryBtnText}>Library</Text>
          </Pressable>

          <Pressable
            onPress={onPickDeviceAudio}
            style={({ pressed }) => [
              styles.smallChip,
              styles.deviceBtn,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.deviceBtnText}>
              {isDeviceTrack ? 'Replace' : '+ My Music'}
            </Text>
          </Pressable>

          {currentMusic ? (
            <Pressable
              onPress={onToggleCurrentMusicPreview}
              style={({ pressed }) => [
                styles.smallChip,
                isCurrentPreviewing && styles.previewBtnActive,
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.smallChipText,
                  isCurrentPreviewing && styles.previewBtnTextActive,
                ]}>
                {isCurrentPreviewing ? '⏹' : '▶'}
              </Text>
            </Pressable>
          ) : null}

          {currentMusic?.id !== defaultPreset.id ? (
            <Pressable
              onPress={onResetDefaultMusic}
              style={({ pressed }) => [
                styles.smallChip,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.smallChipText}>Default</Text>
            </Pressable>
          ) : null}

          {currentMusic ? (
            <Pressable
              onPress={onRemoveMusic}
              style={({ pressed }) => [
                styles.smallChip,
                styles.removeChip,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.removeChipText}>Remove</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {currentMusic ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.controlsRow}>
          <Text style={styles.controlLabel}>Vol</Text>
          {VOLUME_STEPS.map(step => {
            const isSelected = Math.abs(currentMusic.volume - step) < 0.08;
            return (
              <Pressable
                key={step}
                onPress={() => onChangeVolume(step)}
                style={[
                  styles.volChip,
                  isSelected && styles.volChipActive,
                ]}>
                <Text
                  style={[
                    styles.volChipText,
                    isSelected && styles.volChipTextActive,
                  ]}>
                  {Math.round(step * 100)}%
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={onToggleFadeIn}
            style={[
              styles.volChip,
              currentMusic.fadeIn && styles.fadeChipActive,
            ]}>
            <Text
              style={[
                styles.volChipText,
                currentMusic.fadeIn && styles.fadeChipTextActive,
              ]}>
              Fade In {currentMusic.fadeIn ? 'ON' : 'OFF'}
            </Text>
          </Pressable>

          <Pressable
            onPress={onToggleFadeOut}
            style={[
              styles.volChip,
              currentMusic.fadeOut && styles.fadeChipActive,
            ]}>
            <Text
              style={[
                styles.volChipText,
                currentMusic.fadeOut && styles.fadeChipTextActive,
              ]}>
              Fade Out {currentMusic.fadeOut ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        </ScrollView>
      ) : null}

      {previewInfo ? (
        <View
          style={[
            styles.routingBanner,
            (previewInfo.isRemoteSubmix || previewInfo.streamVolume === 0) &&
              styles.routingBannerWarn,
          ]}>
          <Text
            style={[
              styles.routingBannerText,
              (previewInfo.isRemoteSubmix || previewInfo.streamVolume === 0) &&
                styles.routingBannerWarnText,
            ]}
            numberOfLines={2}>
            {previewInfo.streamVolume === 0
              ? 'Phone Media Volume is 0 — turn up device volume to hear preview.'
              : previewInfo.isRemoteSubmix
                ? `Playing via ${previewInfo.routedDeviceLabel} — audio is captured by screen mirroring instead of phone speaker.`
                : `Playing via ${previewInfo.routedDeviceLabel} (${Math.round(previewInfo.durationMs / 1000)}s · Vol ${previewInfo.streamVolume}/${previewInfo.maxStreamVolume})`}
          </Text>
        </View>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryRow}>
        {MUSIC_CATEGORIES.map(category => {
          const active = quickCategory === category;
          const isRecommended =
            category === defaultPreset.recommendedCategory;
          return (
            <Pressable
              key={category}
              onPress={() => setQuickCategory(category)}
              style={[
                styles.categoryPill,
                active && styles.categoryPillActive,
              ]}>
              <Text
                style={[
                  styles.categoryPillText,
                  active && styles.categoryPillTextActive,
                ]}>
                {isRecommended ? `★ ${category}` : category}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.trackList}>
        {filteredTracks.map(track => {
          const isSelected = currentMusic?.id === track.id;
          const isPreviewing = previewingTrackId === track.id;
          const isTemplateDefault = defaultPreset.id === track.id;

          return (
            <View
              key={track.id}
              style={[styles.trackCard, isSelected && styles.trackCardActive]}>
              <View style={styles.trackTopRow}>
                <Text style={styles.trackTitle} numberOfLines={1}>
                  {track.title}
                </Text>
                <Text style={styles.categoryBadge}>
                  {isTemplateDefault ? 'Preset' : track.category}
                </Text>
              </View>

              <Text style={styles.trackMeta} numberOfLines={1}>
                {formatPlaybackTime(track.durationSec)} · {track.bpm} BPM ·{' '}
                {track.mood}
              </Text>

              <View style={styles.trackActions}>
                <Pressable
                  onPress={() => onTogglePreview(track)}
                  style={({ pressed }) => [
                    styles.previewBtn,
                    isPreviewing && styles.previewBtnActive,
                    pressed && styles.pressed,
                  ]}>
                  <Text
                    style={[
                      styles.previewBtnText,
                      isPreviewing && styles.previewBtnTextActive,
                    ]}>
                    {isPreviewing ? '⏹ Stop' : '▶ Play'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => onSelectTrack(track)}
                  style={({ pressed }) => [
                    styles.selectBtn,
                    isSelected && styles.selectBtnActive,
                    pressed && styles.pressed,
                  ]}>
                  <Text
                    style={[
                      styles.selectBtnText,
                      isSelected && styles.selectBtnTextActive,
                    ]}>
                    {isSelected ? 'Selected ✓' : 'Use'}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 7,
  },
  currentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  currentInfo: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionLabel: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  sourceBadge: {
    backgroundColor: COLORS.secondarySoft,
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  sourceBadgeDevice: {
    backgroundColor: COLORS.accentSoft,
  },
  sourceBadgeText: {
    color: COLORS.secondaryAccent,
    fontSize: 9,
    fontWeight: '800',
  },
  sourceBadgeTextDevice: {
    color: COLORS.accent,
  },
  subLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  smallChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  smallChipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  libraryBtn: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  libraryBtnText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  deviceBtn: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryAccent,
  },
  deviceBtnText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  removeChip: {
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  removeChipText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '700',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  controlLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginRight: 2,
  },
  volChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  volChipActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  fadeChipActive: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryAccent,
  },
  volChipText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  volChipTextActive: {
    color: COLORS.accent,
  },
  fadeChipTextActive: {
    color: COLORS.secondaryAccent,
  },
  categoryRow: {
    gap: 6,
    paddingVertical: 1,
  },
  categoryPill: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  categoryPillActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  categoryPillText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  categoryPillTextActive: {
    color: COLORS.accent,
  },
  routingBanner: {
    backgroundColor: COLORS.secondarySoft,
    borderWidth: 1,
    borderColor: COLORS.secondaryAccent,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  routingBannerWarn: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: COLORS.warning,
  },
  routingBannerText: {
    color: COLORS.secondaryAccent,
    fontSize: 10,
    fontWeight: '600',
  },
  routingBannerWarnText: {
    color: COLORS.warning,
  },
  trackList: {
    gap: 8,
    paddingVertical: 2,
  },
  trackCard: {
    width: 172,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 9,
    gap: 5,
  },
  trackCardActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
  },
  trackTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  trackTitle: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  categoryBadge: {
    color: COLORS.secondaryAccent,
    fontSize: 9,
    fontWeight: '800',
    backgroundColor: COLORS.secondarySoft,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  trackMeta: {
    color: COLORS.textSecondary,
    fontSize: 10,
  },
  trackActions: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  previewBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 7,
    paddingVertical: 5,
    alignItems: 'center',
  },
  previewBtnActive: {
    borderColor: COLORS.secondaryAccent,
    backgroundColor: COLORS.secondarySoft,
  },
  previewBtnText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  previewBtnTextActive: {
    color: COLORS.secondaryAccent,
  },
  selectBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 7,
    paddingVertical: 5,
    alignItems: 'center',
  },
  selectBtnActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  selectBtnText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  selectBtnTextActive: {
    color: COLORS.white,
  },
  pressed: {
    opacity: 0.78,
  },
});
