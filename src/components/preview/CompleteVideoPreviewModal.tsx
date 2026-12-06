import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  GestureResponderEvent,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  pauseAudioPreview,
  playAudioTrack,
  resumeAudioPreview,
  seekAudioPreview,
  setAudioPreviewVolume,
  stopAudioPreview,
} from '../../services/audioPreview';
import { COLORS } from '../../theme/colors';
import { TemplateProject, TemplateSlotState } from '../../types/project';
import { formatTransitionLabel } from '../../utils/templateUtils';
import {
  buildTimelineSegments,
  computeEffectiveAudioVolume,
  formatPlaybackTime,
  getActiveSegmentAtTime,
  getActiveTextOverlaysAtTime,
} from '../../utils/timelineEngine';
import { InteractiveTextLayerCanvas } from '../editor/InteractiveTextLayerCanvas';
import {
  ASPECT_RATIO_VALUES,
  EffectOverlayLayer,
  getTransitionAnimatedStyle,
} from './previewVisuals';
import { VbVideoPlayer } from './VbVideoPlayer';

interface CompleteVideoPreviewModalProps {
  visible: boolean;
  project: TemplateProject;
  onClose: () => void;
}

export function CompleteVideoPreviewModal({
  visible,
  project,
  onClose,
}: CompleteVideoPreviewModalProps) {
  const safeAreaInsets = useSafeAreaInsets();
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [seekVersion, setSeekVersion] = useState(0);
  const [seekTargetClipMs, setSeekTargetClipMs] = useState(0);
  const [barWidth, setBarWidth] = useState(1);
  const [outgoingSlotState, setOutgoingSlotState] =
    useState<TemplateSlotState | null>(null);

  const transitionAnim = useRef(new Animated.Value(1)).current;
  const flashVeilAnim = useRef(new Animated.Value(0)).current;
  const audioStartedRef = useRef(false);
  const lastAudioVolumeRef = useRef(-1);
  const prevSegmentIndexRef = useRef(-1);
  const prevSlotStateRef = useRef<TemplateSlotState | null>(null);
  const currentTimeRef = useRef(0);
  const isManualSeekRef = useRef(false);
  const previewSessionRef = useRef(0);
  const isPlayingRef = useRef(false);
  const lastNativeSeekAtRef = useRef(0);

  const { segments, totalDurationSec } = useMemo(
    () => buildTimelineSegments(project.slots),
    [project.slots],
  );

  const activeState = useMemo(
    () => getActiveSegmentAtTime(segments, currentTimeSec),
    [currentTimeSec, segments],
  );

  const activeOverlays = useMemo(
    () => getActiveTextOverlaysAtTime(project.textOverlays, currentTimeSec),
    [currentTimeSec, project.textOverlays],
  );

  const syncMusicStart = useCallback(
    async (startSec: number) => {
      if (!project.music) {
        return;
      }
      const sessionId = ++previewSessionRef.current;
      const vol = computeEffectiveAudioVolume(
        project.music.volume,
        project.music.fadeOut,
        startSec,
        totalDurationSec,
        Boolean(project.music.fadeIn),
      );
      lastAudioVolumeRef.current = vol;
      audioStartedRef.current = true;
      try {
        await playAudioTrack(project.music, startSec * 1000, vol);
        if (sessionId !== previewSessionRef.current || !isPlayingRef.current) {
          audioStartedRef.current = false;
          await stopAudioPreview().catch(() => {});
        }
      } catch {
        audioStartedRef.current = false;
      }
    },
    [project.music, totalDurationSec],
  );

  const stopEverything = useCallback(() => {
    previewSessionRef.current += 1;
    isPlayingRef.current = false;
    setIsPlaying(false);
    setIsBuffering(false);
    audioStartedRef.current = false;
    stopAudioPreview().catch(() => {});
  }, []);

  // Reset & start automatically when modal opens; clean up on close
  useEffect(() => {
    if (!visible) {
      stopEverything();
      return;
    }

    currentTimeRef.current = 0;
    setCurrentTimeSec(0);
    setVideoError(null);
    setIsBuffering(false);
    setOutgoingSlotState(null);
    prevSegmentIndexRef.current = -1;
    prevSlotStateRef.current = null;
    setSeekTargetClipMs(0);
    setSeekVersion(v => v + 1);
    isPlayingRef.current = true;
    setIsPlaying(true);
    syncMusicStart(0);

    return () => {
      previewSessionRef.current += 1;
      isPlayingRef.current = false;
      stopAudioPreview().catch(() => {});
      audioStartedRef.current = false;
    };
  }, [syncMusicStart, visible, stopEverything]);

  // Pause immediately if app goes to background
  useEffect(() => {
    if (!visible) {
      return;
    }
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        isPlayingRef.current = false;
        setIsPlaying(false);
        pauseAudioPreview().catch(() => {});
      }
    });
    return () => sub.remove();
  }, [visible]);

  // Trigger transition animation when entering a new slot
  const activeSegmentIndex = activeState?.segmentIndex ?? -1;
  const activeSlotState = activeState?.segment.slotState ?? null;
  const activeTransition = activeSlotState?.slot.transition ?? 'none';

  useEffect(() => {
    if (!visible || activeSegmentIndex < 0 || !activeSlotState) {
      return;
    }
    if (prevSegmentIndexRef.current === activeSegmentIndex) {
      return;
    }

    const previousSlot = prevSlotStateRef.current;
    prevSegmentIndexRef.current = activeSegmentIndex;
    prevSlotStateRef.current = activeSlotState;
    setVideoError(null);
    setIsBuffering(false);

    if (isManualSeekRef.current) {
      isManualSeekRef.current = false;
    } else {
      setSeekTargetClipMs(0);
    }

    if (activeTransition === 'none') {
      setOutgoingSlotState(null);
      transitionAnim.setValue(1);
      flashVeilAnim.setValue(0);
      return;
    }

    setOutgoingSlotState(previousSlot);
    transitionAnim.setValue(0);
    Animated.timing(transitionAnim, {
      toValue: 1,
      duration: 550,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setOutgoingSlotState(null);
      }
    });

    if (activeTransition === 'flash' || activeTransition === 'blur') {
      flashVeilAnim.setValue(activeTransition === 'flash' ? 0.85 : 0.45);
      Animated.timing(flashVeilAnim, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }).start();
    } else {
      flashVeilAnim.setValue(0);
    }
  }, [
    activeSegmentIndex,
    activeSlotState,
    activeTransition,
    flashVeilAnim,
    transitionAnim,
    visible,
  ]);

  // Master synchronized playback clock
  useEffect(() => {
    if (!visible || !isPlaying || isBuffering || totalDurationSec <= 0) {
      return;
    }

    let rafId = 0;
    let lastNow = Date.now();

    const tick = () => {
      const now = Date.now();
      const deltaSec = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;

      const nextTime = currentTimeRef.current + deltaSec;
      if (nextTime >= totalDurationSec) {
        currentTimeRef.current = totalDurationSec;
        setCurrentTimeSec(totalDurationSec);
        previewSessionRef.current += 1;
        isPlayingRef.current = false;
        setIsPlaying(false);
        audioStartedRef.current = false;
        stopAudioPreview().catch(() => {});
        return;
      }

      currentTimeRef.current = nextTime;
      setCurrentTimeSec(nextTime);

      if (project.music && audioStartedRef.current) {
        const effVol = computeEffectiveAudioVolume(
          project.music.volume,
          project.music.fadeOut,
          nextTime,
          totalDurationSec,
          Boolean(project.music.fadeIn),
        );
        if (Math.abs(effVol - lastAudioVolumeRef.current) >= 0.04) {
          lastAudioVolumeRef.current = effVol;
          setAudioPreviewVolume(effVol).catch(() => {});
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isBuffering, isPlaying, project.music, totalDurationSec, visible]);

  const handleTogglePlayPause = useCallback(async () => {
    if (isPlaying) {
      isPlayingRef.current = false;
      setIsPlaying(false);
      await pauseAudioPreview().catch(() => {});
      return;
    }

    if (currentTimeRef.current >= totalDurationSec) {
      currentTimeRef.current = 0;
      setCurrentTimeSec(0);
      setOutgoingSlotState(null);
      prevSegmentIndexRef.current = -1;
      prevSlotStateRef.current = null;
      setSeekTargetClipMs(0);
      setSeekVersion(v => v + 1);
      isPlayingRef.current = true;
      setIsPlaying(true);
      await syncMusicStart(0);
      return;
    }

    isPlayingRef.current = true;
    setIsPlaying(true);
    if (project.music) {
      if (audioStartedRef.current) {
        const resumed = await resumeAudioPreview().catch(() => false);
        if (!resumed && isPlayingRef.current) {
          await syncMusicStart(currentTimeRef.current);
        }
      } else {
        await syncMusicStart(currentTimeRef.current);
      }
    }
  }, [isPlaying, project.music, syncMusicStart, totalDurationSec]);

  const handleReplay = useCallback(async () => {
    currentTimeRef.current = 0;
    setCurrentTimeSec(0);
    setVideoError(null);
    setIsBuffering(false);
    setOutgoingSlotState(null);
    prevSegmentIndexRef.current = -1;
    prevSlotStateRef.current = null;
    setSeekTargetClipMs(0);
    setSeekVersion(v => v + 1);
    isPlayingRef.current = true;
    setIsPlaying(true);
    await syncMusicStart(0);
  }, [syncMusicStart]);

  const seekToTime = useCallback(
    async (targetSec: number, commitNativeSeek: boolean = true) => {
      const clamped = Math.max(0, Math.min(totalDurationSec, targetSec));
      currentTimeRef.current = clamped;
      setCurrentTimeSec(clamped);

      const now = Date.now();
      if (!commitNativeSeek && now - lastNativeSeekAtRef.current < 110) {
        return;
      }
      lastNativeSeekAtRef.current = now;

      const targetState = getActiveSegmentAtTime(segments, clamped);
      if (targetState) {
        isManualSeekRef.current = true;
        setSeekTargetClipMs(Math.round(targetState.localTimeSec * 1000));
        setSeekVersion(v => v + 1);
      }

      if (project.music && audioStartedRef.current) {
        await seekAudioPreview(clamped * 1000).catch(() => {});
        const effVol = computeEffectiveAudioVolume(
          project.music.volume,
          project.music.fadeOut,
          clamped,
          totalDurationSec,
          Boolean(project.music.fadeIn),
        );
        lastAudioVolumeRef.current = effVol;
        setAudioPreviewVolume(effVol).catch(() => {});
      }
    },
    [project.music, segments, totalDurationSec],
  );

  const handleScrubTouch = useCallback(
    (event: GestureResponderEvent, commitNativeSeek: boolean = true) => {
      if (barWidth <= 0 || totalDurationSec <= 0) {
        return;
      }
      const x = Math.max(0, Math.min(barWidth, event.nativeEvent.locationX));
      const targetSec = (x / barWidth) * totalDurationSec;
      seekToTime(targetSec, commitNativeSeek);
    },
    [barWidth, seekToTime, totalDurationSec],
  );

  const handleClose = useCallback(() => {
    stopEverything();
    onClose();
  }, [onClose, stopEverything]);

  if (!visible) {
    return null;
  }

  const slot = activeState?.segment.slotState.slot;
  const media = activeState?.segment.slotState.media ?? null;
  const animStyle = getTransitionAnimatedStyle(
    slot?.transition ?? 'none',
    transitionAnim,
  );
  const progressPct =
    totalDurationSec > 0
      ? Math.min(100, (currentTimeSec / totalDurationSec) * 100)
      : 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleClose}>
      <View
        style={[
          styles.container,
          {
            paddingTop: safeAreaInsets.top,
            paddingBottom: safeAreaInsets.bottom,
          },
        ]}>
        <View style={styles.header}>
          <Pressable
            onPress={handleClose}
            style={({ pressed }) => [
              styles.closeBtn,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.closeBtnText}>✕</Text>
          </Pressable>

          <View style={styles.headerMeta}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {project.template.title}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              Complete Preview · {project.template.aspectRatio} ·{' '}
              {project.music ? `♪ ${project.music.title}` : 'No Music'}
            </Text>
          </View>

          <View style={styles.statePill}>
            <Text style={styles.statePillText}>
              {isBuffering ? 'BUFFERING' : isPlaying ? 'PLAYING' : 'PAUSED'}
            </Text>
          </View>
        </View>

        <View style={styles.stageWrap}>
          <View
            style={[
              styles.canvas,
              { aspectRatio: ASPECT_RATIO_VALUES[project.template.aspectRatio] },
            ]}>
            {outgoingSlotState ? (
              <View pointerEvents="none" style={styles.outgoingLayer}>
                {outgoingSlotState.media ? (
                  outgoingSlotState.media.kind === 'photo' ? (
                    <Image
                      source={{ uri: outgoingSlotState.media.uri }}
                      style={styles.mediaFill}
                      resizeMode="cover"
                    />
                  ) : null
                ) : (
                  <Image
                    source={project.template.thumbnail}
                    style={styles.mediaFill}
                    resizeMode="cover"
                  />
                )}
                <EffectOverlayLayer effect={outgoingSlotState.slot.effect} />
              </View>
            ) : null}

            <Animated.View style={[styles.mediaLayer, animStyle]}>
              {media ? (
                media.kind === 'video' ? (
                  <VbVideoPlayer
                    key={slot?.id ?? 'video'}
                    sourceUri={media.uri}
                    paused={!isPlaying}
                    volume={project.music ? 0 : 1}
                    seekPositionMs={seekTargetClipMs}
                    seekRequestId={seekVersion}
                    style={styles.mediaFill}
                    onBufferingChange={setIsBuffering}
                    onError={msg => setVideoError(msg)}
                  />
                ) : (
                  <Image
                    source={{ uri: media.uri }}
                    style={styles.mediaFill}
                    resizeMode="cover"
                  />
                )
              ) : (
                <View style={styles.emptySlotStage}>
                  <Image
                    source={project.template.thumbnail}
                    style={styles.emptySlotImage}
                    resizeMode="cover"
                  />
                  {slot ? (
                    <View style={styles.emptySlotOverlay}>
                      <Text style={styles.emptySlotLabel}>
                        Slot #{slot.index} · No Media Assigned
                      </Text>
                    </View>
                  ) : null}
                </View>
              )}
            </Animated.View>

            {slot ? <EffectOverlayLayer effect={slot.effect} /> : null}

            <Animated.View
              pointerEvents="none"
              style={[styles.flashVeil, { opacity: flashVeilAnim }]}
            />

            <InteractiveTextLayerCanvas
              overlays={activeOverlays.map(item => item.overlay)}
              overlayProgressMap={Object.fromEntries(
                activeOverlays.map(item => [
                  item.overlay.id,
                  item.localProgress,
                ]),
              )}
              interactive={false}
            />

            {isBuffering ? (
              <View style={styles.bufferingOverlay}>
                <ActivityIndicator size="large" color={COLORS.accent} />
              </View>
            ) : null}

            {videoError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText} numberOfLines={2}>
                  {videoError}
                </Text>
              </View>
            ) : null}

            {slot ? (
              <View style={styles.slotBadge}>
                <Text style={styles.slotBadgeText}>
                  Slot {slot.index}/{segments.length} ·{' '}
                  {formatTransitionLabel(slot.transition)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.controlsCard}>
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>
              {formatPlaybackTime(currentTimeSec)}
            </Text>
            <Text style={styles.slotInfoText} numberOfLines={1}>
              {slot ? `${slot.label}` : ''}
            </Text>
            <Text style={styles.timeText}>
              {formatPlaybackTime(totalDurationSec)}
            </Text>
          </View>

          <View
            onLayout={e => setBarWidth(Math.max(1, e.nativeEvent.layout.width))}
            onStartShouldSetResponder={() => true}
            onResponderGrant={e => handleScrubTouch(e, true)}
            onResponderMove={e => handleScrubTouch(e, false)}
            onResponderRelease={e => handleScrubTouch(e, true)}
            style={styles.seekTrackWrap}>
            <View style={styles.seekTrackBg}>
              <View style={[styles.seekTrackFill, { width: `${progressPct}%` }]} />
              {segments.slice(1).map(seg => {
                const leftPct =
                  totalDurationSec > 0
                    ? (seg.startSec / totalDurationSec) * 100
                    : 0;
                return (
                  <View
                    key={seg.slotState.slot.id}
                    style={[styles.slotTick, { left: `${leftPct}%` }]}
                  />
                );
              })}
            </View>
            <View style={[styles.seekThumb, { left: `${progressPct}%` }]} />
          </View>

          <View style={styles.buttonsRow}>
            <Pressable
              onPress={handleReplay}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.secondaryBtnText}>↺ Replay</Text>
            </Pressable>

            <Pressable
              onPress={handleTogglePlayPause}
              style={({ pressed }) => [
                styles.playBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.playBtnText}>
                {isPlaying
                  ? '❚❚ Pause'
                  : currentTimeSec >= totalDurationSec
                    ? '▶ Replay'
                    : '▶ Play'}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleClose}
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.secondaryBtnText}>Edit</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  headerMeta: {
    flex: 1,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  headerSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  statePill: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  statePillText: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  stageWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  canvas: {
    maxHeight: '100%',
    maxWidth: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: COLORS.black,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
  },
  mediaLayer: {
    width: '100%',
    height: '100%',
  },
  outgoingLayer: {
    position: 'absolute',
    inset: 0,
  },
  emptySlotStage: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  emptySlotImage: {
    width: '100%',
    height: '100%',
    opacity: 0.4,
  },
  emptySlotOverlay: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  emptySlotLabel: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  mediaFill: {
    width: '100%',
    height: '100%',
  },
  flashVeil: {
    position: 'absolute',
    inset: 0,
    backgroundColor: COLORS.white,
  },
  textWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 5,
  },
  textTop: {
    top: 38,
  },
  textCenter: {
    top: '44%',
  },
  textBottom: {
    bottom: 42,
  },
  overlayText: {
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  minimalTagPill: {
    backgroundColor: 'rgba(11, 13, 18, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    overflow: 'hidden',
  },
  bufferingOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorBanner: {
    position: 'absolute',
    bottom: 40,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    borderRadius: 8,
    padding: 8,
  },
  errorText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  slotBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  slotBadgeText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  controlsCard: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  timeText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  slotInfoText: {
    flex: 1,
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  seekTrackWrap: {
    height: 26,
    justifyContent: 'center',
    position: 'relative',
  },
  seekTrackBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
    position: 'relative',
  },
  seekTrackFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 3,
  },
  slotTick: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  seekThumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.accent,
    marginLeft: -7,
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  playBtn: {
    flex: 1.5,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  playBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.82,
  },
});
