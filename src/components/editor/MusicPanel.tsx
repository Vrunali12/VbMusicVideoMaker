import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SAMPLE_MUSIC_TRACKS,
  SampleMusicTrack,
} from '../../data/sampleMusic';
import { AudioPreviewPlaybackInfo } from '../../services/audioPreview';
import { COLORS } from '../../theme/colors';
import { MusicTrack } from '../../types/project';
import { TemplateMusicPreset } from '../../types/template';

interface MusicPanelProps {
  defaultPreset: TemplateMusicPreset;
  currentMusic: MusicTrack | null;
  previewingTrackId: string | null;
  previewInfo: AudioPreviewPlaybackInfo | null;
  onTogglePreview: (track: SampleMusicTrack) => void;
  onToggleCurrentMusicPreview: () => void;
  onSelectTrack: (track: SampleMusicTrack) => void;
  onPickDeviceAudio: () => void;
  onChangeVolume: (volume: number) => void;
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
  onTogglePreview,
  onToggleCurrentMusicPreview,
  onSelectTrack,
  onPickDeviceAudio,
  onChangeVolume,
  onToggleFadeOut,
  onRemoveMusic,
  onResetDefaultMusic,
}: MusicPanelProps) {
  const isDeviceTrack = currentMusic?.sourceType === 'device';
  const isCurrentPreviewing =
    currentMusic !== null && previewingTrackId === currentMusic.id;

  return (
    <View style={styles.container}>
      <View style={styles.currentHeader}>
        <View style={styles.currentInfo}>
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
                  {isDeviceTrack ? 'Device Audio' : 'Template / Sample'}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.subLabel} numberOfLines={1}>
            {currentMusic
              ? isDeviceTrack
                ? `Custom file · ${currentMusic.durationSec}s · Vol ${Math.round(currentMusic.volume * 100)}%`
                : `${currentMusic.bpm ?? defaultPreset.bpm} BPM · ${currentMusic.mood ?? defaultPreset.mood} · Vol ${Math.round(currentMusic.volume * 100)}%`
              : `Template Default: ${defaultPreset.title} (${defaultPreset.bpm} BPM)`}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={onPickDeviceAudio}
            style={({ pressed }) => [
              styles.smallChip,
              styles.deviceBtn,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.deviceBtnText}>
              {isDeviceTrack ? 'Replace Audio' : '+ Device Audio'}
            </Text>
          </Pressable>

          {isDeviceTrack && currentMusic ? (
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
        <View style={styles.controlsRow}>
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
            onPress={onToggleFadeOut}
            style={[
              styles.volChip,
              styles.fadeChip,
              currentMusic.fadeOut && styles.fadeChipActive,
            ]}>
            <Text
              style={[
                styles.volChipText,
                currentMusic.fadeOut && styles.volChipTextActive,
              ]}>
              Fade Out {currentMusic.fadeOut ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        </View>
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
        contentContainerStyle={styles.trackList}>
        {SAMPLE_MUSIC_TRACKS.map(track => {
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
                {isTemplateDefault ? (
                  <Text style={styles.defaultTag}>Preset</Text>
                ) : null}
              </View>

              <Text style={styles.trackMeta} numberOfLines={1}>
                {track.bpm} BPM · {track.mood}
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
                    {isPreviewing ? '⏹ Stop' : '▶ Preview'}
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
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 8,
  },
  currentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
  fadeChip: {
    marginLeft: 'auto',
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
    color: COLORS.textPrimary,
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
    gap: 6,
  },
  trackTitle: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  defaultTag: {
    color: COLORS.secondaryAccent,
    fontSize: 9,
    fontWeight: '800',
    backgroundColor: COLORS.secondarySoft,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: 'hidden',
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
    borderColor: COLORS.warning,
    backgroundColor: 'rgba(245, 158, 11, 0.16)',
  },
  previewBtnText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  previewBtnTextActive: {
    color: COLORS.warning,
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
  routingBanner: {
    backgroundColor: COLORS.secondarySoft,
    borderWidth: 1,
    borderColor: COLORS.secondaryAccent,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  routingBannerWarn: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: COLORS.warning,
  },
  routingBannerText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '600',
  },
  routingBannerWarnText: {
    color: COLORS.warning,
  },
});
