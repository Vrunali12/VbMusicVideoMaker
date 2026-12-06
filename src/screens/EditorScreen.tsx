import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  BackHandler,
  Keyboard,
  KeyboardEvent,
  LayoutChangeEvent,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderBar } from '../components/HeaderBar';
import {
  MusicLibraryModal,
  MusicLibrarySourceTab,
} from '../components/editor/MusicLibraryModal';
import { ExportModal } from '../components/export/ExportModal';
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
  MusicTrack,
  TemplateProject,
  TransitionType,
} from '../types/project';
import { VideoTemplate } from '../types/template';
import {
  createProjectFromTemplate,
  hasUnsavedEditorChanges,
  validateTemplateSlots,
} from '../utils/projectValidation';
import {
  createNewTextOverlay,
  duplicateTextOverlay,
  MAX_TEXT_LAYERS,
  sortOverlaysByZIndex,
} from '../utils/textLayerLayout';
import { buildTimelineSegments } from '../utils/timelineEngine';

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
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isMusicLibraryOpen, setIsMusicLibraryOpen] = useState(false);
  const [musicLibraryTab, setMusicLibraryTab] =
    useState<MusicLibrarySourceTab>('builtin');
  const [customMusicTracks, setCustomMusicTracks] = useState<MusicTrack[]>([]);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardAvoidPadding, setKeyboardAvoidPadding] = useState(0);
  const baselineHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const isLeaveDialogVisibleRef = useRef(false);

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
    if (
      activeTab !== 'music' &&
      !isMusicLibraryOpen &&
      !isCompletePreviewOpen &&
      previewingTrackId
    ) {
      stopAudioPreview().catch(() => {});
      setPreviewingTrackId(null);
      setPreviewInfo(null);
    }
  }, [activeTab, isCompletePreviewOpen, isMusicLibraryOpen, previewingTrackId]);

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
      const extraPadding = Math.max(
        0,
        imeHeight - osShrink - safeAreaInsets.bottom,
      );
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
  }, [safeAreaInsets.bottom]);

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

  const selectedSlotTiming = useMemo(() => {
    const { segments } = buildTimelineSegments(project.slots);
    const match = segments.find(
      seg => seg.slotState.slot.id === selectedSlotState.slot.id,
    );
    return {
      startSec: match?.startSec ?? 0,
      endSec: match?.endSec ?? selectedSlotState.slot.durationSec,
    };
  }, [project.slots, selectedSlotState.slot.durationSec, selectedSlotState.slot.id]);

  const activeOverlayId = useMemo(() => {
    if (project.textOverlays.length === 0) {
      return null;
    }
    const found = project.textOverlays.find(
      o => o.id === project.selectedOverlayId,
    );
    return found?.id ?? project.textOverlays[0].id;
  }, [project.selectedOverlayId, project.textOverlays]);

  const hasUnsavedChanges = useMemo(
    () => hasUnsavedEditorChanges(project),
    [project],
  );

  const confirmAndLeave = useCallback(() => {
    isLeaveDialogVisibleRef.current = false;
    Keyboard.dismiss();
    stopAudioPreview().catch(() => {});
    setPreviewingTrackId(null);
    setPreviewInfo(null);
    onBackToHome();
  }, [onBackToHome]);

  const handleBackPress = useCallback(() => {
    if (!hasUnsavedChanges) {
      confirmAndLeave();
      return;
    }

    if (isLeaveDialogVisibleRef.current) {
      return;
    }

    isLeaveDialogVisibleRef.current = true;
    Keyboard.dismiss();

    Alert.alert(
      'Discard Unsaved Changes?',
      'You have unsaved media or template customizations. Going back will discard your current edits.',
      [
        {
          text: 'Keep Editing',
          style: 'cancel',
          onPress: () => {
            isLeaveDialogVisibleRef.current = false;
          },
        },
        {
          text: 'Discard & Exit',
          style: 'destructive',
          onPress: confirmAndLeave,
        },
      ],
      {
        cancelable: true,
        onDismiss: () => {
          isLeaveDialogVisibleRef.current = false;
        },
      },
    );
  }, [confirmAndLeave, hasUnsavedChanges]);

  useEffect(() => {
    if (isCompletePreviewOpen) {
      return;
    }

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        handleBackPress();
        return true;
      },
    );

    return () => subscription.remove();
  }, [handleBackPress, isCompletePreviewOpen]);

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

  const handleChangeSlotDuration = useCallback((deltaSec: number) => {
    setProject(prev => ({
      ...prev,
      slots: prev.slots.map(item => {
        if (item.slot.id !== prev.selectedSlotId) {
          return item;
        }
        const nextDur = Number(
          Math.min(10, Math.max(0.6, item.slot.durationSec + deltaSec)).toFixed(1),
        );
        return { ...item, slot: { ...item.slot, durationSec: nextDur } };
      }),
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
        prev.music?.fadeIn ?? false,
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

  const handleToggleMusicFadeIn = useCallback(() => {
    setProject(prev =>
      prev.music
        ? { ...prev, music: { ...prev.music, fadeIn: !prev.music.fadeIn } }
        : prev,
    );
  }, []);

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

  const handleOpenMusicLibrary = useCallback((tab: MusicLibrarySourceTab) => {
    setMusicLibraryTab(tab);
    setIsMusicLibraryOpen(true);
  }, []);

  const handleCloseMusicLibrary = useCallback(() => {
    stopAudioPreview().catch(() => {});
    setPreviewingTrackId(null);
    setPreviewInfo(null);
    setIsMusicLibraryOpen(false);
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

    const pickedTrack: MusicTrack = {
      ...result.track,
      fadeIn: project.music?.fadeIn ?? false,
    };

    await stopAudioPreview().catch(() => {});
    setPreviewingTrackId(null);
    setPreviewInfo(null);
    setCustomMusicTracks(prev => [pickedTrack, ...prev]);

    if (!isMusicLibraryOpen) {
      // Stage in My Music and open Music Library so user can preview before applying
      setMusicLibraryTab('device');
      setIsMusicLibraryOpen(true);
    }
  }, [
    isMusicLibraryOpen,
    project.music?.fadeIn,
    project.music?.fadeOut,
    project.music?.volume,
    project.template.defaultMusic.defaultVolume,
    project.template.defaultMusic.fadeOut,
  ]);

  const handleApplyCustomTrack = useCallback((track: MusicTrack) => {
    setProject(prev => ({
      ...prev,
      music: {
        ...track,
        volume: prev.music?.volume ?? track.volume,
        fadeIn: prev.music?.fadeIn ?? Boolean(track.fadeIn),
        fadeOut: prev.music?.fadeOut ?? track.fadeOut,
      },
    }));
  }, []);

  const handleRemoveCustomTrack = useCallback((trackId: string) => {
    setCustomMusicTracks(prev => prev.filter(item => item.id !== trackId));
    setProject(prev =>
      prev.music?.id === trackId ? { ...prev, music: null } : prev,
    );
    if (previewingTrackId === trackId) {
      stopAudioPreview().catch(() => {});
      setPreviewingTrackId(null);
      setPreviewInfo(null);
    }
  }, [previewingTrackId]);

  const handleToggleCustomPreview = useCallback(
    async (track: MusicTrack) => {
      if (previewingTrackId === track.id) {
        await stopAudioPreview().catch(() => {});
        setPreviewingTrackId(null);
        setPreviewInfo(null);
        return;
      }
      try {
        const vol =
          project.music?.volume ?? project.template.defaultMusic.defaultVolume;
        const info = await playAudioTrack(track, 0, vol);
        setPreviewingTrackId(track.id);
        setPreviewInfo(info);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to preview audio file.';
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

  const handleSelectOverlayFromCanvas = useCallback((id: string) => {
    setProject(prev => ({ ...prev, selectedOverlayId: id }));
    setActiveTab('text');
  }, []);

  const handleAddOverlay = useCallback(() => {
    setProject(prev => {
      if (prev.textOverlays.length >= MAX_TEXT_LAYERS) {
        return prev;
      }
      const created = createNewTextOverlay(
        prev.textOverlays,
        validation.totalDurationSec,
        selectedSlotTiming.startSec,
      );
      return {
        ...prev,
        textOverlays: [...prev.textOverlays, created],
        selectedOverlayId: created.id,
      };
    });
  }, [selectedSlotTiming.startSec, validation.totalDurationSec]);

  const handleDuplicateOverlay = useCallback((id: string) => {
    setProject(prev => {
      if (prev.textOverlays.length >= MAX_TEXT_LAYERS) {
        return prev;
      }
      const source = prev.textOverlays.find(item => item.id === id);
      if (!source) {
        return prev;
      }
      const copy = duplicateTextOverlay(source, prev.textOverlays);
      return {
        ...prev,
        textOverlays: [...prev.textOverlays, copy],
        selectedOverlayId: copy.id,
      };
    });
  }, []);

  const handleDeleteOverlay = useCallback((id: string) => {
    setProject(prev => {
      const remaining = prev.textOverlays.filter(item => item.id !== id);
      const nextSelected =
        prev.selectedOverlayId === id
          ? remaining[0]?.id ?? null
          : prev.selectedOverlayId;
      return {
        ...prev,
        textOverlays: remaining,
        selectedOverlayId: nextSelected,
      };
    });
  }, []);

  const handleBringOverlayForward = useCallback((id: string) => {
    setProject(prev => {
      const ordered = sortOverlaysByZIndex(prev.textOverlays);
      const target = ordered.find(item => item.id === id);
      if (!target) {
        return prev;
      }
      const without = ordered.filter(item => item.id !== id);
      const reordered = [...without, target].map((item, idx) => ({
        ...item,
        zIndex: idx,
      }));
      return {
        ...prev,
        textOverlays: reordered,
      };
    });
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

  const handleResetAllOverlays = useCallback(() => {
    setProject(prev => {
      const defaults = createProjectFromTemplate(prev.template).textOverlays;
      return {
        ...prev,
        textOverlays: defaults,
        selectedOverlayId: defaults[0]?.id ?? null,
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

    stopAudioPreview().catch(() => {});
    setPreviewingTrackId(null);
    setPreviewInfo(null);
    Keyboard.dismiss();
    setIsExportModalOpen(true);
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
        textOverlays={project.textOverlays}
        selectedOverlayId={activeOverlayId}
        isTextEditingActive={activeTab === 'text'}
        currentMusic={project.music}
        transitionTriggerKey={transitionTriggerKey}
        onPickSlotMedia={handlePickSlotMedia}
        onSelectOverlay={handleSelectOverlayFromCanvas}
        onUpdateOverlay={handleUpdateOverlay}
        onDeleteOverlay={handleDeleteOverlay}
        onDuplicateOverlay={handleDuplicateOverlay}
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
        onChangeSlotDuration={handleChangeSlotDuration}
        onClearSelectedSlot={() =>
          handleClearSlotMedia(selectedSlotState.slot.id)
        }
        onClearAllSlots={handleClearAllSlots}
        currentMusic={project.music}
        previewingTrackId={previewingTrackId}
        previewInfo={previewInfo}
        onToggleMusicPreview={handleToggleMusicPreview}
        onToggleCurrentMusicPreview={handleToggleCurrentMusicPreview}
        onOpenMusicLibrary={handleOpenMusicLibrary}
        onSelectMusicTrack={handleSelectMusicTrack}
        onPickDeviceAudio={handlePickDeviceAudio}
        onChangeMusicVolume={handleChangeMusicVolume}
        onToggleMusicFadeIn={handleToggleMusicFadeIn}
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
        selectedOverlayId={activeOverlayId}
        isKeyboardVisible={isKeyboardVisible}
        selectedSlotStartSec={selectedSlotTiming.startSec}
        selectedSlotEndSec={selectedSlotTiming.endSec}
        onSelectOverlay={handleSelectOverlay}
        onAddOverlay={handleAddOverlay}
        onDuplicateOverlay={handleDuplicateOverlay}
        onDeleteOverlay={handleDeleteOverlay}
        onBringOverlayForward={handleBringOverlayForward}
        onUpdateOverlay={handleUpdateOverlay}
        onResetAllOverlays={handleResetAllOverlays}
      />

      <MusicLibraryModal
        visible={isMusicLibraryOpen}
        initialTab={musicLibraryTab}
        defaultPreset={project.template.defaultMusic}
        currentMusic={project.music}
        customTracks={customMusicTracks}
        previewingTrackId={previewingTrackId}
        previewInfo={previewInfo}
        onClose={handleCloseMusicLibrary}
        onToggleSamplePreview={handleToggleMusicPreview}
        onSelectSampleTrack={handleSelectMusicTrack}
        onPickDeviceFile={handlePickDeviceAudio}
        onToggleCustomPreview={handleToggleCustomPreview}
        onApplyCustomTrack={handleApplyCustomTrack}
        onRemoveCustomTrack={handleRemoveCustomTrack}
        onRemoveAppliedMusic={handleRemoveMusic}
      />

      <CompleteVideoPreviewModal
        visible={isCompletePreviewOpen}
        project={project}
        onClose={() => setIsCompletePreviewOpen(false)}
      />

      <ExportModal
        visible={isExportModalOpen}
        project={project}
        validation={validation}
        onClose={() => setIsExportModalOpen(false)}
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
