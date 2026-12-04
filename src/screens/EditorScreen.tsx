import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardEvent,
  LayoutChangeEvent,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderBar } from '../components/HeaderBar';
import { CompleteVideoPreviewModal } from '../components/preview/CompleteVideoPreviewModal';
import { PreviewStage } from '../components/PreviewStage';
import { SlotTimelineStrip } from '../components/SlotTimelineStrip';
import { ToolDock } from '../components/ToolDock';
import {
  createDefaultMusicForTemplate,
  SampleMusicTrack,
  toMusicTrack,
} from '../data/sampleMusic';
import {
  AudioPreviewPlaybackInfo,
  playAudioTrack,
  playSampleAudio,
  setAudioPreviewVolume,
  stopAudioPreview,
  subscribeAudioPreviewEnded,
} from '../services/audioPreview';
import { pickDeviceAudioTrack } from '../services/deviceAudioPicker';
import { pickMediaForSlots } from '../services/mediaPicker';
import { COLORS } from '../theme/colors';
import {
  EditableTextOverlay,
  EditorTab,
  EffectType,
  TemplateProject,
  TransitionType,
} from '../types/project';
import { VideoTemplate } from '../types/template';
import {
  createProjectFromTemplate,
  validateTemplateSlots,
} from '../utils/projectValidation';

interface EditorScreenProps {
  template: VideoTemplate;
  onBackToHome: () => void;
}

export function EditorScreen({ template, onBackToHome }: EditorScreenProps) {
  const safeAreaInsets = useSafeAreaInsets();
  const [project, setProject] = useState<TemplateProject>(() =>
    createProjectFromTemplate(template),
  );
  const [activeTab, setActiveTab] = useState<EditorTab>('slots');
  const [previewingTrackId, setPreviewingTrackId] = useState<string | null>(
    null,
  );
  const [previewInfo, setPreviewInfo] =
    useState<AudioPreviewPlaybackInfo | null>(null);
  const [transitionTriggerKey, setTransitionTriggerKey] = useState(0);
  const [isCompletePreviewOpen, setIsCompletePreviewOpen] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardAvoidPadding, setKeyboardAvoidPadding] = useState(0);
  const baselineHeightRef = useRef(0);
  const currentHeightRef = useRef(0);

  useEffect(() => {
    const unsubscribe = subscribeAudioPreviewEnded(() => {
      setPreviewingTrackId(null);
      setPreviewInfo(null);
    });
    return () => {
      unsubscribe();
      stopAudioPreview().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const onKeyboardShow = (event: KeyboardEvent) => {
      setIsKeyboardVisible(true);
      const imeHeight = event.endCoordinates?.height ?? 0;
      const osShrink =
        baselineHeightRef.current > 0 && currentHeightRef.current > 0
          ? Math.max(0, baselineHeightRef.current - currentHeightRef.current)
          : 0;
      const extraPadding = Math.max(0, imeHeight - osShrink);
      setKeyboardAvoidPadding(extraPadding);
    };

    const onKeyboardHide = () => {
      setIsKeyboardVisible(false);
      setKeyboardAvoidPadding(0);
    };

    const showSub = Keyboard.addListener(showEvent, onKeyboardShow);
    const hideSub = Keyboard.addListener(hideEvent, onKeyboardHide);
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleContainerLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextHeight = event.nativeEvent.layout.height;
      currentHeightRef.current = nextHeight;
      if (!isKeyboardVisible && nextHeight > 0) {
        baselineHeightRef.current = nextHeight;
      }
    },
    [isKeyboardVisible],
  );

  const validation = useMemo(
    () => validateTemplateSlots(project.slots),
    [project.slots],
  );

  const selectedSlotState = useMemo(() => {
    const found = project.slots.find(
      item => item.slot.id === project.selectedSlotId,
    );
    return found ?? project.slots[0];
  }, [project.selectedSlotId, project.slots]);

  const defaultSlotRecipe = useMemo(
    () =>
      project.template.slots.find(
        s => s.id === selectedSlotState.slot.id,
      ) ?? selectedSlotState.slot,
    [project.template.slots, selectedSlotState.slot],
  );

  const activeOverlay = useMemo(() => {
    if (project.textOverlays.length === 0) {
      return null;
    }
    return (
      project.textOverlays.find(o => o.id === project.selectedOverlayId) ??
      project.textOverlays[0]
    );
  }, [project.selectedOverlayId, project.textOverlays]);

  const handleBackPress = useCallback(() => {
    stopAudioPreview().catch(() => {});
    setPreviewingTrackId(null);
    setPreviewInfo(null);
    onBackToHome();
  }, [onBackToHome]);

  const handleSelectSlot = useCallback((slotId: string) => {
    setProject(prev => ({ ...prev, selectedSlotId: slotId }));
  }, []);

  const handlePickSlotMedia = useCallback(
    async (slotId: string) => {
      const target = project.slots.find(item => item.slot.id === slotId);
      if (!target) {
        return;
      }

      const result = await pickMediaForSlots(target.slot.acceptedType, 1);

      if (result.error) {
        Alert.alert('Invalid Media Selection', result.error);
        return;
      }

      if (result.cancelled || result.assets.length === 0) {
        return;
      }

      const picked = result.assets[0];
      setProject(prev => ({
        ...prev,
        selectedSlotId: slotId,
        slots: prev.slots.map(item =>
          item.slot.id === slotId ? { ...item, media: picked } : item,
        ),
      }));
      setActiveTab('slots');
    },
    [project.slots],
  );

  const handleAutoFillPhotos = useCallback(async () => {
    const emptyPhotoIds = validation.emptyPhotoSlotIds;
    if (emptyPhotoIds.length === 0) {
      return;
    }

    const result = await pickMediaForSlots('photo', emptyPhotoIds.length);

    if (result.error) {
      Alert.alert('Photo Selection Error', result.error);
      return;
    }

    if (result.cancelled || result.assets.length === 0) {
      return;
    }

    setProject(prev => {
      let assetCursor = 0;
      let firstFilledId: string | null = null;

      const nextSlots = prev.slots.map(item => {
        if (
          !item.media &&
          item.slot.acceptedType === 'photo' &&
          assetCursor < result.assets.length
        ) {
          const assigned = result.assets[assetCursor];
          assetCursor += 1;
          if (!firstFilledId) {
            firstFilledId = item.slot.id;
          }
          return { ...item, media: assigned };
        }
        return item;
      });

      return {
        ...prev,
        slots: nextSlots,
        selectedSlotId: firstFilledId ?? prev.selectedSlotId,
      };
    });

    if (result.rejectedCount > 0) {
      Alert.alert(
        'Some Files Skipped',
        `${result.rejectedCount} selected file(s) were skipped because only supported photos can fill photo slots.`,
      );
    }

    setActiveTab('slots');
  }, [validation.emptyPhotoSlotIds]);

  const handleClearSlotMedia = useCallback((slotId: string) => {
    setProject(prev => ({
      ...prev,
      slots: prev.slots.map(item =>
        item.slot.id === slotId ? { ...item, media: null } : item,
      ),
    }));
  }, []);

  const handleClearAllSlots = useCallback(() => {
    Alert.alert(
      'Clear Template Media',
      'Remove media from all template slots? The template structure and timing will remain intact.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () =>
            setProject(prev => ({
              ...prev,
              slots: prev.slots.map(item => ({ ...item, media: null })),
            })),
        },
      ],
    );
  }, []);

  const handleToggleMusicPreview = useCallback(
    async (track: SampleMusicTrack) => {
      if (previewingTrackId === track.id) {
        await stopAudioPreview().catch(() => {});
        setPreviewingTrackId(null);
        setPreviewInfo(null);
        return;
      }

      try {
        const volume =
          project.music?.volume ?? project.template.defaultMusic.defaultVolume;
        const info = await playSampleAudio(track.rawResourceName, volume, true);
        setPreviewingTrackId(track.id);
        setPreviewInfo(info);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to preview audio track.';
        Alert.alert('Audio Preview Error', message);
        setPreviewingTrackId(null);
        setPreviewInfo(null);
      }
    },
    [
      previewingTrackId,
      project.music?.volume,
      project.template.defaultMusic.defaultVolume,
    ],
  );

  const handleSelectMusicTrack = useCallback((track: SampleMusicTrack) => {
    setProject(prev => ({
      ...prev,
      music: toMusicTrack(
        track,
        prev.music?.volume ?? prev.template.defaultMusic.defaultVolume,
        prev.music?.fadeOut ?? prev.template.defaultMusic.fadeOut,
      ),
    }));
  }, []);

  const handleChangeMusicVolume = useCallback(
    (volume: number) => {
      setProject(prev =>
        prev.music
          ? { ...prev, music: { ...prev.music, volume } }
          : prev,
      );
      if (previewingTrackId) {
        setAudioPreviewVolume(volume).catch(() => {});
      }
    },
    [previewingTrackId],
  );

  const handleToggleMusicFadeOut = useCallback(() => {
    setProject(prev =>
      prev.music
        ? { ...prev, music: { ...prev.music, fadeOut: !prev.music.fadeOut } }
        : prev,
    );
  }, []);

  const handleRemoveMusic = useCallback(() => {
    stopAudioPreview().catch(() => {});
    setPreviewingTrackId(null);
    setPreviewInfo(null);
    setProject(prev => ({ ...prev, music: null }));
  }, []);

  const handleResetDefaultMusic = useCallback(() => {
    setProject(prev => ({
      ...prev,
      music: createDefaultMusicForTemplate(prev.template),
    }));
  }, []);

  const handlePickDeviceAudio = useCallback(async () => {
    const defaultVol =
      project.music?.volume ?? project.template.defaultMusic.defaultVolume;
    const defaultFade =
      project.music?.fadeOut ?? project.template.defaultMusic.fadeOut;

    const result = await pickDeviceAudioTrack(defaultVol, defaultFade);

    if (result.error) {
      Alert.alert('Audio Selection Error', result.error);
      return;
    }

    if (result.cancelled || !result.track) {
      return;
    }

    await stopAudioPreview().catch(() => {});
    setPreviewingTrackId(null);
    setPreviewInfo(null);
    setProject(prev => ({ ...prev, music: result.track }));
  }, [
    project.music?.fadeOut,
    project.music?.volume,
    project.template.defaultMusic.defaultVolume,
    project.template.defaultMusic.fadeOut,
  ]);

  const handleToggleCurrentMusicPreview = useCallback(async () => {
    const current = project.music;
    if (!current) {
      return;
    }
    if (previewingTrackId === current.id) {
      await stopAudioPreview().catch(() => {});
      setPreviewingTrackId(null);
      setPreviewInfo(null);
      return;
    }

    try {
      const info = await playAudioTrack(current, 0);
      setPreviewingTrackId(current.id);
      setPreviewInfo(info);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to preview audio track.';
      Alert.alert('Audio Preview Error', message);
      setPreviewingTrackId(null);
      setPreviewInfo(null);
    }
  }, [previewingTrackId, project.music]);

  const handleSelectSlotTransition = useCallback((transition: TransitionType) => {
    setProject(prev => ({
      ...prev,
      slots: prev.slots.map(item =>
        item.slot.id === prev.selectedSlotId
          ? { ...item, slot: { ...item.slot, transition } }
          : item,
      ),
    }));
    setTransitionTriggerKey(k => k + 1);
  }, []);

  const handleApplyTransitionToAll = useCallback(() => {
    const activeTransition = selectedSlotState.slot.transition;
    setProject(prev => ({
      ...prev,
      slots: prev.slots.map(item => ({
        ...item,
        slot: { ...item.slot, transition: activeTransition },
      })),
    }));
    setTransitionTriggerKey(k => k + 1);
  }, [selectedSlotState.slot.transition]);

  const handleResetSlotTransition = useCallback(() => {
    const defaultTrans = defaultSlotRecipe.transition;
    setProject(prev => ({
      ...prev,
      slots: prev.slots.map(item =>
        item.slot.id === prev.selectedSlotId
          ? { ...item, slot: { ...item.slot, transition: defaultTrans } }
          : item,
      ),
    }));
    setTransitionTriggerKey(k => k + 1);
  }, [defaultSlotRecipe.transition]);

  const handleSelectSlotEffect = useCallback((effect: EffectType) => {
    setProject(prev => ({
      ...prev,
      slots: prev.slots.map(item =>
        item.slot.id === prev.selectedSlotId
          ? { ...item, slot: { ...item.slot, effect } }
          : item,
      ),
    }));
  }, []);

  const handleApplyEffectToAll = useCallback(() => {
    const activeEffect = selectedSlotState.slot.effect;
    setProject(prev => ({
      ...prev,
      slots: prev.slots.map(item => ({
        ...item,
        slot: { ...item.slot, effect: activeEffect },
      })),
    }));
  }, [selectedSlotState.slot.effect]);

  const handleResetSlotEffect = useCallback(() => {
    const defaultEff = defaultSlotRecipe.effect;
    setProject(prev => ({
      ...prev,
      slots: prev.slots.map(item =>
        item.slot.id === prev.selectedSlotId
          ? { ...item, slot: { ...item.slot, effect: defaultEff } }
          : item,
      ),
    }));
  }, [defaultSlotRecipe.effect]);

  const handleSelectOverlay = useCallback((id: string) => {
    setProject(prev => ({ ...prev, selectedOverlayId: id }));
  }, []);

  const handleUpdateOverlay = useCallback(
    (id: string, patch: Partial<EditableTextOverlay>) => {
      setProject(prev => ({
        ...prev,
        textOverlays: prev.textOverlays.map(item =>
          item.id === id ? { ...item, ...patch } : item,
        ),
      }));
    },
    [],
  );

  const handleResetOverlay = useCallback((id: string) => {
    setProject(prev => {
      const defaults = createProjectFromTemplate(prev.template).textOverlays;
      const defaultItem = defaults.find(d => d.id === id);
      if (!defaultItem) {
        return prev;
      }
      return {
        ...prev,
        textOverlays: prev.textOverlays.map(item =>
          item.id === id ? defaultItem : item,
        ),
      };
    });
  }, []);

  const handleOpenCompletePreview = useCallback(() => {
    stopAudioPreview().catch(() => {});
    setPreviewingTrackId(null);
    setPreviewInfo(null);
    Keyboard.dismiss();

    if (!validation.isComplete) {
      Alert.alert(
        'Incomplete Template Slots',
        `${validation.statusLabel}\n${validation.missingSummary ?? ''}\n\nYou can still preview the template sequence with placeholders, or finish filling all slots first.`,
        [
          { text: 'Fill Slots', style: 'cancel' },
          {
            text: 'Preview Anyway',
            onPress: () => setIsCompletePreviewOpen(true),
          },
        ],
      );
      return;
    }

    setIsCompletePreviewOpen(true);
  }, [validation]);

  const handlePressExport = useCallback(() => {
    if (!validation.isComplete) {
      Alert.alert(
        'Required Slots Missing',
        `${validation.statusLabel}\n${validation.missingSummary ?? ''}`.trim(),
      );
      return;
    }

    Alert.alert(
      'MP4 Export Coming in Milestone 5',
      'Your complete video preview is ready! Real on-device MP4 rendering with Jetpack Media3 Transformer, gallery saving, and sharing will be implemented in Milestone 5.',
    );
  }, [validation]);

  return (
    <View
      onLayout={handleContainerLayout}
      style={[
        styles.container,
        {
          paddingTop: safeAreaInsets.top,
          paddingBottom: safeAreaInsets.bottom + keyboardAvoidPadding,
        },
      ]}>
      <HeaderBar
        templateTitle={project.template.title}
        validation={validation}
        onBack={handleBackPress}
        onPressPreview={handleOpenCompletePreview}
        onPressExport={handlePressExport}
      />

      <PreviewStage
        template={project.template}
        selectedSlotState={selectedSlotState}
        totalSlots={project.slots.length}
        activeOverlay={activeOverlay}
        currentMusic={project.music}
        transitionTriggerKey={transitionTriggerKey}
        onPickSlotMedia={handlePickSlotMedia}
      />

      {!(isKeyboardVisible && activeTab === 'text') ? (
        <SlotTimelineStrip
          slots={project.slots}
          selectedSlotId={selectedSlotState.slot.id}
          validation={validation}
          onSelectSlot={handleSelectSlot}
          onPickSlotMedia={handlePickSlotMedia}
          onClearSlotMedia={handleClearSlotMedia}
        />
      ) : null}

      <ToolDock
        template={project.template}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        selectedSlotState={selectedSlotState}
        defaultSlotTransition={defaultSlotRecipe.transition}
        defaultSlotEffect={defaultSlotRecipe.effect}
        validation={validation}
        onPickSelectedSlot={() => handlePickSlotMedia(selectedSlotState.slot.id)}
        onAutoFillPhotos={handleAutoFillPhotos}
        onClearSelectedSlot={() =>
          handleClearSlotMedia(selectedSlotState.slot.id)
        }
        onClearAllSlots={handleClearAllSlots}
        currentMusic={project.music}
        previewingTrackId={previewingTrackId}
        previewInfo={previewInfo}
        onToggleMusicPreview={handleToggleMusicPreview}
        onToggleCurrentMusicPreview={handleToggleCurrentMusicPreview}
        onSelectMusicTrack={handleSelectMusicTrack}
        onPickDeviceAudio={handlePickDeviceAudio}
        onChangeMusicVolume={handleChangeMusicVolume}
        onToggleMusicFadeOut={handleToggleMusicFadeOut}
        onRemoveMusic={handleRemoveMusic}
        onResetDefaultMusic={handleResetDefaultMusic}
        onSelectSlotTransition={handleSelectSlotTransition}
        onApplyTransitionToAll={handleApplyTransitionToAll}
        onReplayTransition={() => setTransitionTriggerKey(k => k + 1)}
        onResetSlotTransition={handleResetSlotTransition}
        onSelectSlotEffect={handleSelectSlotEffect}
        onApplyEffectToAll={handleApplyEffectToAll}
        onResetSlotEffect={handleResetSlotEffect}
        textOverlays={project.textOverlays}
        selectedOverlayId={project.selectedOverlayId}
        isKeyboardVisible={isKeyboardVisible}
        onSelectOverlay={handleSelectOverlay}
        onUpdateOverlay={handleUpdateOverlay}
        onResetOverlay={handleResetOverlay}
      />

      <CompleteVideoPreviewModal
        visible={isCompletePreviewOpen}
        project={project}
        onClose={() => setIsCompletePreviewOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
