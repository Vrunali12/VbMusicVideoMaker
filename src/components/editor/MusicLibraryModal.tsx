import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

export type MusicLibrarySourceTab = 'builtin' | 'device';

interface MusicLibraryModalProps {
  visible: boolean;
  initialTab?: MusicLibrarySourceTab;
  defaultPreset: TemplateMusicPreset;
  currentMusic: MusicTrack | null;
  customTracks: ReadonlyArray<MusicTrack>;
  previewingTrackId: string | null;
  previewInfo: AudioPreviewPlaybackInfo | null;
  onClose: () => void;
  onToggleSamplePreview: (track: SampleMusicTrack) => void;
  onSelectSampleTrack: (track: SampleMusicTrack) => void;
  onPickDeviceFile: () => void;
  onToggleCustomPreview: (track: MusicTrack) => void;
  onApplyCustomTrack: (track: MusicTrack) => void;
  onRemoveCustomTrack: (trackId: string) => void;
  onRemoveAppliedMusic: () => void;
}

export function MusicLibraryModal({
  visible,
  initialTab = 'builtin',
  defaultPreset,
  currentMusic,
  customTracks,
  previewingTrackId,
  previewInfo,
  onClose,
  onToggleSamplePreview,
  onSelectSampleTrack,
  onPickDeviceFile,
  onToggleCustomPreview,
  onApplyCustomTrack,
  onRemoveCustomTrack,
  onRemoveAppliedMusic,
}: MusicLibraryModalProps) {
  const insets = useSafeAreaInsets();
  const [sourceTab, setSourceTab] = useState<MusicLibrarySourceTab>(initialTab);
  const [selectedCategory, setSelectedCategory] =
    useState<MusicCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  React.useEffect(() => {
    if (visible) {
      setSourceTab(initialTab);
    }
  }, [initialTab, visible]);

  const filteredSamples = useMemo(
    () => filterSampleMusicTracks(selectedCategory, searchQuery),
    [searchQuery, selectedCategory],
  );

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(16, insets.bottom + 10) },
          ]}>
          <View style={styles.header}>
            <View style={styles.headerTitles}>
              <Text style={styles.headerTitle}>Music Library</Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {currentMusic
                  ? `Active: ♪ ${currentMusic.title} (${formatPlaybackTime(currentMusic.durationSec)})`
                  : 'No background music active'}
              </Text>
            </View>

            {currentMusic ? (
              <Pressable
                onPress={onRemoveAppliedMusic}
                style={({ pressed }) => [
                  styles.muteBtn,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.muteBtnText}>No Music</Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.doneBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.doneBtnText}>Done</Text>
            </Pressable>
          </View>

          <View style={styles.sourceTabs}>
            <Pressable
              onPress={() => setSourceTab('builtin')}
              style={[
                styles.sourceTabBtn,
                sourceTab === 'builtin' && styles.sourceTabBtnActive,
              ]}>
              <Text
                style={[
                  styles.sourceTabText,
                  sourceTab === 'builtin' && styles.sourceTabTextActive,
                ]}>
                Built-in Music
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setSourceTab('device')}
              style={[
                styles.sourceTabBtn,
                sourceTab === 'device' && styles.sourceTabBtnActive,
              ]}>
              <Text
                style={[
                  styles.sourceTabText,
                  sourceTab === 'device' && styles.sourceTabTextActive,
                ]}>
                My Music ({customTracks.length})
              </Text>
            </Pressable>
          </View>

          {previewInfo ? (
            <View
              style={[
                styles.routingBanner,
                (previewInfo.isRemoteSubmix || previewInfo.streamVolume === 0) &&
                  styles.routingBannerWarn,
              ]}>
              <Text
                style={[
                  styles.routingText,
                  (previewInfo.isRemoteSubmix ||
                    previewInfo.streamVolume === 0) &&
                    styles.routingTextWarn,
                ]}
                numberOfLines={2}>
                {previewInfo.streamVolume === 0
                  ? 'Media volume is 0 — raise phone volume to hear music preview.'
                  : previewInfo.isRemoteSubmix
                    ? `Playing via ${previewInfo.routedDeviceLabel}`
                    : `Previewing: ${previewInfo.trackName} (${Math.round(previewInfo.durationMs / 1000)}s)`}
              </Text>
            </View>
          ) : null}

          {sourceTab === 'builtin' ? (
            <>
              <View style={styles.searchWrap}>
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search tracks, mood, or category..."
                  placeholderTextColor={COLORS.textMuted}
                  returnKeyType="search"
                  onSubmitEditing={() => Keyboard.dismiss()}
                  style={styles.searchInput}
                />
                {searchQuery.length > 0 ? (
                  <Pressable
                    onPress={() => setSearchQuery('')}
                    style={styles.clearSearchBtn}>
                    <Text style={styles.clearSearchText}>✕</Text>
                  </Pressable>
                ) : null}
              </View>

              <ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
                style={styles.categoryScroll}
                contentContainerStyle={styles.categoryList}>
                {MUSIC_CATEGORIES.map(category => {
                  const isActive = category === selectedCategory;
                  const isRecommended =
                    category === defaultPreset.recommendedCategory;
                  return (
                    <Pressable
                      key={category}
                      onPress={() => setSelectedCategory(category)}
                      style={[
                        styles.categoryChip,
                        isActive && styles.categoryChipActive,
                      ]}>
                      <Text
                        style={[
                          styles.categoryChipText,
                          isActive && styles.categoryChipTextActive,
                        ]}>
                        {isRecommended ? `★ ${category} (Rec)` : category}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <ScrollView
                style={styles.verticalListScroll}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.trackScrollContent}>
                {filteredSamples.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyTitle}>No matching tracks</Text>
                    <Text style={styles.emptySub}>
                      Try clearing your search or switching music category.
                    </Text>
                  </View>
                ) : (
                  filteredSamples.map(track => {
                    const isSelected = currentMusic?.id === track.id;
                    const isPreviewing = previewingTrackId === track.id;
                    const isDefault = defaultPreset.id === track.id;

                    return (
                      <View
                        key={track.id}
                        style={[
                          styles.trackRow,
                          isSelected && styles.trackRowActive,
                        ]}>
                        <Pressable
                          onPress={() => onToggleSamplePreview(track)}
                          style={({ pressed }) => [
                            styles.playCircle,
                            isPreviewing && styles.playCircleActive,
                            pressed && styles.pressed,
                          ]}>
                          <Text
                            style={[
                              styles.playCircleIcon,
                              isPreviewing && styles.playCircleIconActive,
                            ]}>
                            {isPreviewing ? '⏹' : '▶'}
                          </Text>
                        </Pressable>

                        <View style={styles.trackInfo}>
                          <View style={styles.trackTitleRow}>
                            <Text style={styles.trackName} numberOfLines={1}>
                              {track.title}
                            </Text>
                            <View style={styles.categoryTag}>
                              <Text style={styles.categoryTagText}>
                                {track.category}
                              </Text>
                            </View>
                            {isDefault ? (
                              <Text style={styles.presetTag}>Preset</Text>
                            ) : null}
                          </View>
                          <Text style={styles.trackMeta} numberOfLines={1}>
                            {formatPlaybackTime(track.durationSec)} ·{' '}
                            {track.mood} · {track.bpm} BPM
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => onSelectSampleTrack(track)}
                          style={({ pressed }) => [
                            styles.useBtn,
                            isSelected && styles.useBtnSelected,
                            pressed && styles.pressed,
                          ]}>
                          <Text
                            style={[
                              styles.useBtnText,
                              isSelected && styles.useBtnTextSelected,
                            ]}>
                            {isSelected ? 'Selected ✓' : 'Use'}
                          </Text>
                        </Pressable>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            </>
          ) : (
            <ScrollView
              style={styles.verticalListScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.deviceTabContent}>
              <View style={styles.deviceHeroCard}>
                <Text style={styles.deviceHeroTitle}>
                  Import Music from Phone Storage
                </Text>
                <Text style={styles.deviceHeroSub}>
                  Supports MP3, WAV, M4A, AAC, OGG, and FLAC files. Pick a file
                  to preview it before applying to your video.
                </Text>
                <Pressable
                  onPress={onPickDeviceFile}
                  style={({ pressed }) => [
                    styles.pickFileBtn,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.pickFileBtnText}>
                    {customTracks.length > 0
                      ? '+ Pick / Replace Phone Audio'
                      : '+ Choose Audio File from Phone'}
                  </Text>
                </Pressable>
              </View>

              {customTracks.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>No phone audio added yet</Text>
                  <Text style={styles.emptySub}>
                    Tap the button above to browse audio files stored on your
                    device.
                  </Text>
                </View>
              ) : (
                customTracks.map(track => {
                  const isSelected = currentMusic?.id === track.id;
                  const isPreviewing = previewingTrackId === track.id;

                  return (
                    <View
                      key={track.id}
                      style={[
                        styles.trackRow,
                        isSelected && styles.trackRowActive,
                      ]}>
                      <Pressable
                        onPress={() => onToggleCustomPreview(track)}
                        style={({ pressed }) => [
                          styles.playCircle,
                          isPreviewing && styles.playCircleActive,
                          pressed && styles.pressed,
                        ]}>
                        <Text
                          style={[
                            styles.playCircleIcon,
                            isPreviewing && styles.playCircleIconActive,
                          ]}>
                          {isPreviewing ? '⏹' : '▶'}
                        </Text>
                      </Pressable>

                      <View style={styles.trackInfo}>
                        <View style={styles.trackTitleRow}>
                          <Text style={styles.trackName} numberOfLines={1}>
                            {track.title}
                          </Text>
                          <View style={styles.deviceTag}>
                            <Text style={styles.deviceTagText}>
                              {track.mood ?? 'Audio'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.trackMeta} numberOfLines={1}>
                          {formatPlaybackTime(track.durationSec)} ·{' '}
                          {track.artist ?? 'Phone Storage'}
                        </Text>
                      </View>

                      <View style={styles.customActions}>
                        <Pressable
                          onPress={() => onApplyCustomTrack(track)}
                          style={({ pressed }) => [
                            styles.useBtn,
                            isSelected && styles.useBtnSelected,
                            pressed && styles.pressed,
                          ]}>
                          <Text
                            style={[
                              styles.useBtnText,
                              isSelected && styles.useBtnTextSelected,
                            ]}>
                            {isSelected ? 'Using ✓' : 'Use'}
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={() => onRemoveCustomTrack(track.id)}
                          style={({ pressed }) => [
                            styles.removeMiniBtn,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.removeMiniText}>✕</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 7, 14, 0.84)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    height: '82%',
    paddingTop: 14,
    paddingHorizontal: 16,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    flexShrink: 0,
  },
  headerTitles: {
    flex: 1,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  headerSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  muteBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  muteBtnText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '700',
  },
  doneBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  doneBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  sourceTabs: {
    flexDirection: 'row',
    gap: 8,
    flexShrink: 0,
  },
  sourceTabBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: 'center',
  },
  sourceTabBtnActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  sourceTabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  sourceTabTextActive: {
    color: COLORS.accent,
    fontWeight: '800',
  },
  routingBanner: {
    backgroundColor: COLORS.secondarySoft,
    borderWidth: 1,
    borderColor: COLORS.secondaryAccent,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexShrink: 0,
  },
  routingBannerWarn: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: COLORS.warning,
  },
  routingText: {
    color: COLORS.secondaryAccent,
    fontSize: 11,
    fontWeight: '600',
  },
  routingTextWarn: {
    color: COLORS.warning,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexShrink: 0,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    paddingVertical: 8,
  },
  clearSearchBtn: {
    padding: 4,
  },
  clearSearchText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  categoryScroll: {
    flexGrow: 0,
    flexShrink: 0,
    minHeight: 38,
  },
  categoryList: {
    gap: 8,
    paddingVertical: 3,
    alignItems: 'center',
  },
  verticalListScroll: {
    flex: 1,
  },
  categoryChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  categoryChipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  categoryChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  categoryChipTextActive: {
    color: COLORS.white,
  },
  trackScrollContent: {
    gap: 8,
    paddingBottom: 14,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 10,
  },
  trackRowActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
  },
  playCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircleActive: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryAccent,
  },
  playCircleIcon: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  playCircleIconActive: {
    color: COLORS.secondaryAccent,
  },
  trackInfo: {
    flex: 1,
    gap: 3,
  },
  trackTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trackName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  categoryTag: {
    backgroundColor: COLORS.surface,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryTagText: {
    color: COLORS.textSecondary,
    fontSize: 9,
    fontWeight: '700',
  },
  deviceTag: {
    backgroundColor: COLORS.secondarySoft,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  deviceTagText: {
    color: COLORS.secondaryAccent,
    fontSize: 9,
    fontWeight: '800',
  },
  presetTag: {
    color: COLORS.secondaryAccent,
    fontSize: 9,
    fontWeight: '800',
    backgroundColor: COLORS.secondarySoft,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
  },
  trackMeta: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  useBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  useBtnSelected: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  useBtnText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  useBtnTextSelected: {
    color: COLORS.white,
    fontWeight: '800',
  },
  deviceTabContent: {
    gap: 10,
    paddingBottom: 14,
  },
  deviceHeroCard: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  deviceHeroTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  deviceHeroSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  pickFileBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 11,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 2,
  },
  pickFileBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  customActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  removeMiniBtn: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  removeMiniText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  emptyBox: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
