import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { EDITOR_TABS } from '../constants/editorPresets';
import { SampleMusicTrack } from '../data/sampleMusic';
import { AudioPreviewPlaybackInfo } from '../services/audioPreview';
import { COLORS } from '../theme/colors';
import {
  EditableTextOverlay,
  EditorTab,
  EffectType,
  MusicTrack,
  TemplateSlotState,
  TransitionType,
} from '../types/project';
import { VideoTemplate } from '../types/template';
import { SlotValidationSummary } from '../utils/projectValidation';
import {
  formatEffectLabel,
  formatTransitionLabel,
} from '../utils/templateUtils';
import { EffectsPanel } from './editor/EffectsPanel';
import { MusicPanel } from './editor/MusicPanel';
import { TextOverlayPanel } from './editor/TextOverlayPanel';
import { TransitionsPanel } from './editor/TransitionsPanel';

interface ToolDockProps {
  template: VideoTemplate;
  activeTab: EditorTab;
  onSelectTab: (tab: EditorTab) => void;
  selectedSlotState: TemplateSlotState;
  defaultSlotTransition: TransitionType;
  defaultSlotEffect: EffectType;
  validation: SlotValidationSummary;
  onPickSelectedSlot: () => void;
  onAutoFillPhotos: () => void;
  onChangeSlotDuration: (deltaSec: number) => void;
  onClearSelectedSlot: () => void;
  onClearAllSlots: () => void;
  currentMusic: MusicTrack | null;
  previewingTrackId: string | null;
  previewInfo: AudioPreviewPlaybackInfo | null;
  onToggleMusicPreview: (track: SampleMusicTrack) => void;
  onToggleCurrentMusicPreview: () => void;
  onOpenMusicLibrary: (tab: 'builtin' | 'device') => void;
  onSelectMusicTrack: (track: SampleMusicTrack) => void;
  onPickDeviceAudio: () => void;
  onChangeMusicVolume: (volume: number) => void;
  onToggleMusicFadeIn: () => void;
  onToggleMusicFadeOut: () => void;
  onRemoveMusic: () => void;
  onResetDefaultMusic: () => void;
  onSelectSlotTransition: (transition: TransitionType) => void;
  onApplyTransitionToAll: () => void;
  onReplayTransition: () => void;
  onResetSlotTransition: () => void;
  onSelectSlotEffect: (effect: EffectType) => void;
  onApplyEffectToAll: () => void;
  onResetSlotEffect: () => void;
  textOverlays: ReadonlyArray<EditableTextOverlay>;
  selectedOverlayId: string | null;
  isKeyboardVisible: boolean;
  selectedSlotStartSec: number;
  selectedSlotEndSec: number;
  onSelectOverlay: (id: string) => void;
  onAddOverlay: () => void;
  onDuplicateOverlay: (id: string) => void;
  onDeleteOverlay: (id: string) => void;
  onBringOverlayForward: (id: string) => void;
  onUpdateOverlay: (
    id: string,
    patch: Partial<EditableTextOverlay>,
  ) => void;
  onResetAllOverlays: () => void;
}

export function ToolDock({
  template,
  activeTab,
  onSelectTab,
  selectedSlotState,
  defaultSlotTransition,
  defaultSlotEffect,
  validation,
  onPickSelectedSlot,
  onAutoFillPhotos,
  onChangeSlotDuration,
  onClearSelectedSlot,
  onClearAllSlots,
  currentMusic,
  previewingTrackId,
  previewInfo,
  onToggleMusicPreview,
  onToggleCurrentMusicPreview,
  onOpenMusicLibrary,
  onSelectMusicTrack,
  onPickDeviceAudio,
  onChangeMusicVolume,
  onToggleMusicFadeIn,
  onToggleMusicFadeOut,
  onRemoveMusic,
  onResetDefaultMusic,
  onSelectSlotTransition,
  onApplyTransitionToAll,
  onReplayTransition,
  onResetSlotTransition,
  onSelectSlotEffect,
  onApplyEffectToAll,
  onResetSlotEffect,
  textOverlays,
  selectedOverlayId,
  isKeyboardVisible,
  selectedSlotStartSec,
  selectedSlotEndSec,
  onSelectOverlay,
  onAddOverlay,
  onDuplicateOverlay,
  onDeleteOverlay,
  onBringOverlayForward,
  onUpdateOverlay,
  onResetAllOverlays,
}: ToolDockProps) {
  const { slot, media } = selectedSlotState;
  const typeLabel =
    slot.acceptedType === 'video'
      ? 'Video'
      : slot.acceptedType === 'photo'
        ? 'Photo'
        : 'Clip';

  const emptyPhotoCount = validation.emptyPhotoSlotIds.length;

  return (
    <View style={styles.container}>
      {activeTab === 'slots' ? (
        <View style={styles.panel}>
          <View style={styles.slotMetaRow}>
            <Text style={styles.slotMetaTitle} numberOfLines={1}>
              #{slot.index} {slot.label}
            </Text>
            <Text style={styles.slotMetaDetails} numberOfLines={1}>
              {typeLabel} · {slot.durationSec}s ·{' '}
              {formatTransitionLabel(slot.transition)} ·{' '}
              {formatEffectLabel(slot.effect)}
            </Text>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={onPickSelectedSlot}
              style={({ pressed }) => [
                styles.actionButton,
                styles.actionPrimary,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.actionPrimaryText}>
                {media ? `Replace ${typeLabel}` : `+ Select ${typeLabel}`}
              </Text>
            </Pressable>

            {emptyPhotoCount > 0 ? (
              <Pressable
                onPress={onAutoFillPhotos}
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.actionSecondary,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.actionSecondaryText}>
                  Fill Photos ({emptyPhotoCount})
                </Text>
              </Pressable>
            ) : null}

            {media ? (
              <Pressable
                onPress={onClearSelectedSlot}
                style={({ pressed }) => [
                  styles.smallAction,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.smallActionText}>Remove</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.footerInfoRow}>
            <Text style={styles.canvasInfoText}>
              {template.aspectRatio} · {template.renderConfig.fps}fps
            </Text>

            <View style={styles.slotDurationGroup}>
              <Text style={styles.canvasInfoText}>Duration</Text>
              <Pressable
                onPress={() => onChangeSlotDuration(-0.5)}
                disabled={slot.durationSec <= 0.6}
                style={({ pressed }) => [
                  styles.durationBtn,
                  slot.durationSec <= 0.6 && styles.durationBtnDisabled,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.durationBtnText}>−0.5s</Text>
              </Pressable>
              <Text style={styles.durationValue}>{slot.durationSec}s</Text>
              <Pressable
                onPress={() => onChangeSlotDuration(0.5)}
                disabled={slot.durationSec >= 10}
                style={({ pressed }) => [
                  styles.durationBtn,
                  slot.durationSec >= 10 && styles.durationBtnDisabled,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.durationBtnText}>+0.5s</Text>
              </Pressable>
            </View>

            {validation.filledCount > 0 ? (
              <Pressable
                onPress={onClearAllSlots}
                style={({ pressed }) => [
                  styles.clearLink,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.clearLinkText}>Clear All</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {activeTab === 'music' ? (
        <MusicPanel
          defaultPreset={template.defaultMusic}
          currentMusic={currentMusic}
          previewingTrackId={previewingTrackId}
          previewInfo={previewInfo}
          onOpenLibrary={onOpenMusicLibrary}
          onTogglePreview={onToggleMusicPreview}
          onToggleCurrentMusicPreview={onToggleCurrentMusicPreview}
          onSelectTrack={onSelectMusicTrack}
          onPickDeviceAudio={onPickDeviceAudio}
          onChangeVolume={onChangeMusicVolume}
          onToggleFadeIn={onToggleMusicFadeIn}
          onToggleFadeOut={onToggleMusicFadeOut}
          onRemoveMusic={onRemoveMusic}
          onResetDefaultMusic={onResetDefaultMusic}
        />
      ) : null}

      {activeTab === 'transitions' ? (
        <TransitionsPanel
          selectedSlotState={selectedSlotState}
          defaultTransition={defaultSlotTransition}
          onSelectTransition={onSelectSlotTransition}
          onApplyToAll={onApplyTransitionToAll}
          onReplayTransition={onReplayTransition}
          onResetSlotTransition={onResetSlotTransition}
        />
      ) : null}

      {activeTab === 'effects' ? (
        <EffectsPanel
          selectedSlotState={selectedSlotState}
          defaultEffect={defaultSlotEffect}
          onSelectEffect={onSelectSlotEffect}
          onApplyToAll={onApplyEffectToAll}
          onResetSlotEffect={onResetSlotEffect}
        />
      ) : null}

      {activeTab === 'text' ? (
        <TextOverlayPanel
          overlays={textOverlays}
          selectedOverlayId={selectedOverlayId}
          allowTextEdit={template.renderConfig.allowTextEdit}
          isKeyboardVisible={isKeyboardVisible}
          totalDurationSec={validation.totalDurationSec}
          selectedSlotStartSec={selectedSlotStartSec}
          selectedSlotEndSec={selectedSlotEndSec}
          onSelectOverlay={onSelectOverlay}
          onAddOverlay={onAddOverlay}
          onDuplicateOverlay={onDuplicateOverlay}
          onDeleteOverlay={onDeleteOverlay}
          onBringOverlayForward={onBringOverlayForward}
          onUpdateOverlay={onUpdateOverlay}
          onResetAllOverlays={onResetAllOverlays}
        />
      ) : null}

      {!(isKeyboardVisible && activeTab === 'text') ? (
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBar}>
          {EDITOR_TABS.map(tab => {
            const isActive = tab.key === activeTab;
            return (
              <Pressable
                key={tab.key}
                onPress={() => onSelectTab(tab.key)}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}>
                <Text
                  style={[styles.tabText, isActive && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  panel: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 9,
  },
  slotMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  slotMetaTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  slotMetaDetails: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPrimary: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  actionSecondary: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryAccent,
  },
  actionPrimaryText: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: '800',
  },
  actionSecondaryText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  smallAction: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallActionText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  footerInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  canvasInfoText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  slotDurationGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  durationBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  durationBtnDisabled: {
    opacity: 0.4,
  },
  durationBtnText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  durationValue: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '800',
    minWidth: 28,
    textAlign: 'center',
  },
  clearLink: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  clearLinkText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
  tabBar: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tabButton: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabButtonActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: COLORS.white,
  },
});
