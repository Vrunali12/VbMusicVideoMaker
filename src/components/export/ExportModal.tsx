import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  cancelVideoExport,
  ExportedVideoResult,
  ExportQuality,
  exportTemplateVideo,
  formatFileSize,
  getExportDimensions,
  shareExportedVideo,
  subscribeExportProgress,
} from '../../services/videoExporter';
import { COLORS } from '../../theme/colors';
import { TemplateProject } from '../../types/project';
import { SlotValidationSummary } from '../../utils/projectValidation';
import { VbVideoPlayer } from '../preview/VbVideoPlayer';

type ExportPhase = 'ready' | 'rendering' | 'success' | 'error';

interface ExportModalProps {
  visible: boolean;
  project: TemplateProject;
  validation: SlotValidationSummary;
  onClose: () => void;
}

export function ExportModal({
  visible,
  project,
  validation,
  onClose,
}: ExportModalProps) {
  const insets = useSafeAreaInsets();
  const [quality, setQuality] = useState<ExportQuality>('1080p');
  const [phase, setPhase] = useState<ExportPhase>('ready');
  const [progress, setProgress] = useState(0);
  const [stageText, setStageText] = useState('Ready to render');
  const [result, setResult] = useState<ExportedVideoResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isPreviewPaused, setIsPreviewPaused] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const exportInFlightRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      if (!exportInFlightRef.current) {
        setPhase('ready');
        setProgress(0);
        setStageText('Ready to render');
        setErrorMsg(null);
        setResult(null);
        setIsCancelling(false);
      }
      return;
    }

    const sub = subscribeExportProgress(evt => {
      setProgress(evt.progress);
      setStageText(evt.stage);
    });

    const appSub = AppState.addEventListener('change', nextState => {
      if (exportInFlightRef.current && nextState === 'active') {
        setStageText(prev =>
          prev.includes('%') ? prev : 'Resuming render status...',
        );
      } else if (!exportInFlightRef.current && nextState !== 'active') {
        setIsPreviewPaused(true);
      }
    });

    return () => {
      sub?.remove();
      appSub.remove();
    };
  }, [visible]);

  const dims720 = useMemo(
    () => getExportDimensions(project.template.aspectRatio, '720p'),
    [project.template.aspectRatio],
  );
  const dims1080 = useMemo(
    () => getExportDimensions(project.template.aspectRatio, '1080p'),
    [project.template.aspectRatio],
  );

  const activeDims = quality === '1080p' ? dims1080 : dims720;

  const previewAspectStyle = useMemo(() => {
    switch (project.template.aspectRatio) {
      case '16:9':
        return { width: '100%' as const, aspectRatio: 16 / 9, maxHeight: 220 };
      case '1:1':
        return { width: 220, height: 220 };
      case '9:16':
      default:
        return { width: 158, height: 280 };
    }
  }, [project.template.aspectRatio]);

  const handleStartExport = useCallback(async () => {
    if (exportInFlightRef.current) {
      return;
    }
    exportInFlightRef.current = true;
    setPhase('rendering');
    setProgress(2);
    setStageText('Initializing Media3 encoder...');
    setErrorMsg(null);
    setResult(null);
    setIsCancelling(false);

    try {
      const exported = await exportTemplateVideo(project, quality);
      exportInFlightRef.current = false;
      setResult(exported);
      setIsPreviewPaused(false);
      setPhase('success');
      setProgress(100);
      setStageText('Saved to Android Gallery');
    } catch (err: unknown) {
      exportInFlightRef.current = false;
      setIsCancelling(false);
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      const message =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message?: unknown }).message)
            : 'MP4 export failed unexpectedly.';

      if (code === 'EXPORT_CANCELLED') {
        setPhase('ready');
        setProgress(0);
        setStageText('Export cancelled');
        return;
      }

      setErrorMsg(message);
      setPhase('error');
    }
  }, [project, quality]);

  const handleCancelExport = useCallback(async () => {
    if (!exportInFlightRef.current || isCancelling) {
      return;
    }
    setIsCancelling(true);
    setStageText('Stopping encoder and cleaning up...');
    try {
      await cancelVideoExport();
    } catch {
      // Promise rejection from native export promise resets state
    }
  }, [isCancelling]);

  const handleShare = useCallback(async () => {
    if (!result || isSharing) {
      return;
    }
    setIsSharing(true);
    try {
      await shareExportedVideo(result.uri, result.title);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to open Android share sheet.';
      setErrorMsg(msg);
    } finally {
      setIsSharing(false);
    }
  }, [isSharing, result]);

  const handleRequestClose = useCallback(() => {
    if (exportInFlightRef.current) {
      handleCancelExport();
      return;
    }
    setIsPreviewPaused(true);
    onClose();
  }, [handleCancelExport, onClose]);

  if (!visible) {
    return null;
  }

  const activeTextCount = project.textOverlays.filter(
    ov => ov.visible !== false && ov.text.trim().length > 0,
  ).length;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleRequestClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.sheet,
            { paddingBottom: Math.max(18, insets.bottom + 12) },
          ]}>
          <View style={styles.headerRow}>
            <View style={styles.headerTitles}>
              <Text style={styles.headerTitle}>Export MP4 Video</Text>
              <Text style={styles.headerSub} numberOfLines={1}>
                {project.template.title} · {project.template.aspectRatio} ·{' '}
                {validation.totalDurationSec}s
              </Text>
            </View>
            <Pressable
              onPress={handleRequestClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.closeText}>
                {phase === 'rendering' ? 'Stop' : '✕'}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}>
            {phase === 'ready' ? (
              <>
                <View style={styles.recipeCard}>
                  <Text style={styles.sectionLabel}>Project Recipe Summary</Text>
                  <View style={styles.recipeGrid}>
                    <View style={styles.recipePill}>
                      <Text style={styles.recipePillText}>
                        {project.slots.length} Clips
                      </Text>
                    </View>
                    <View style={styles.recipePill}>
                      <Text style={styles.recipePillText}>
                        Ratio {project.template.aspectRatio}
                      </Text>
                    </View>
                    <View style={styles.recipePill}>
                      <Text style={styles.recipePillText}>
                        {project.music ? `♫ ${project.music.title}` : 'No Music'}
                      </Text>
                    </View>
                    <View style={styles.recipePill}>
                      <Text style={styles.recipePillText}>
                        {activeTextCount} Text Overlays
                      </Text>
                    </View>
                  </View>
                </View>

                <Text style={styles.sectionLabel}>Choose Export Resolution</Text>
                <View style={styles.qualityRow}>
                  <Pressable
                    onPress={() => setQuality('720p')}
                    style={[
                      styles.qualityCard,
                      quality === '720p' && styles.qualityCardActive,
                    ]}>
                    <View style={styles.qualityHeader}>
                      <Text
                        style={[
                          styles.qualityTitle,
                          quality === '720p' && styles.qualityTitleActive,
                        ]}>
                        720p HD
                      </Text>
                      <Text style={styles.qualityBadge}>FAST</Text>
                    </View>
                    <Text style={styles.qualityDims}>
                      {dims720.width} × {dims720.height} px
                    </Text>
                    <Text style={styles.qualityHint}>
                      Quick render · Smaller file size for chat & quick share
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setQuality('1080p')}
                    style={[
                      styles.qualityCard,
                      quality === '1080p' && styles.qualityCardActive,
                    ]}>
                    <View style={styles.qualityHeader}>
                      <Text
                        style={[
                          styles.qualityTitle,
                          quality === '1080p' && styles.qualityTitleActive,
                        ]}>
                        1080p Full HD
                      </Text>
                      <Text style={styles.qualityBadgeBest}>BEST</Text>
                    </View>
                    <Text style={styles.qualityDims}>
                      {dims1080.width} × {dims1080.height} px
                    </Text>
                    <Text style={styles.qualityHint}>
                      Crisp Reels / YouTube quality · H.264 + AAC MP4
                    </Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={handleStartExport}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.primaryButtonText}>
                    Render & Save MP4 ({activeDims.width}×{activeDims.height})
                  </Text>
                </Pressable>
              </>
            ) : null}

            {phase === 'rendering' ? (
              <View style={styles.renderingBox}>
                <ActivityIndicator size="large" color={COLORS.accent} />
                <Text style={styles.percentText}>{progress}%</Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.max(4, Math.min(100, progress))}%` },
                    ]}
                  />
                </View>
                <Text style={styles.stageText}>{stageText}</Text>
                <Text style={styles.renderHint}>
                  Encoding {activeDims.width}×{activeDims.height} MP4 with
                  transitions, effects, timed text, and audio via Media3
                  Transformer. Please keep app active.
                </Text>

                <Pressable
                  onPress={handleCancelExport}
                  disabled={isCancelling}
                  style={({ pressed }) => [
                    styles.cancelButton,
                    isCancelling && styles.disabledButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.cancelButtonText}>
                    {isCancelling ? 'Cancelling...' : 'Cancel Export'}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {phase === 'success' && result ? (
              <View style={styles.successBox}>
                <View style={styles.successBanner}>
                  <Text style={styles.successBadge}>✓ MP4 SAVED TO GALLERY</Text>
                  <Text style={styles.successPath} numberOfLines={2}>
                    {result.filePath}
                  </Text>
                </View>

                <View style={styles.playerCenter}>
                  <View style={[styles.videoFrame, previewAspectStyle]}>
                    <VbVideoPlayer
                      sourceUri={result.uri}
                      paused={isPreviewPaused}
                      volume={1}
                      seekPositionMs={0}
                      seekRequestId={0}
                      style={styles.videoFill}
                    />
                  </View>
                  <Pressable
                    onPress={() => setIsPreviewPaused(p => !p)}
                    style={({ pressed }) => [
                      styles.playToggleBtn,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.playToggleText}>
                      {isPreviewPaused ? '▶ Play Exported MP4' : '❚❚ Pause Video'}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>
                    {result.width}×{result.height} ·{' '}
                    {result.durationSec.toFixed(1)}s ·{' '}
                    {formatFileSize(result.fileSizeBytes)}
                  </Text>
                </View>

                <Pressable
                  onPress={handleShare}
                  disabled={isSharing}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.primaryButtonText}>
                    {isSharing ? 'Opening Share Sheet...' : 'Share Video'}
                  </Text>
                </Pressable>

                <View style={styles.secondaryActions}>
                  <Pressable
                    onPress={() => {
                      setIsPreviewPaused(true);
                      setPhase('ready');
                    }}
                    style={({ pressed }) => [
                      styles.secondaryButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.secondaryButtonText}>
                      Export Another Quality
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleRequestClose}
                    style={({ pressed }) => [
                      styles.secondaryButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.secondaryButtonText}>Done</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {phase === 'error' ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorTitle}>MP4 Export Failed</Text>
                <Text style={styles.errorBody}>
                  {errorMsg ?? 'Unknown rendering error occurred.'}
                </Text>
                <View style={styles.secondaryActions}>
                  <Pressable
                    onPress={() => setPhase('ready')}
                    style={({ pressed }) => [
                      styles.secondaryButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.secondaryButtonText}>Back</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleStartExport}
                    style={({ pressed }) => [
                      styles.retryButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.primaryButtonText}>Retry Export</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </ScrollView>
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
    maxHeight: '90%',
    paddingTop: 14,
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitles: {
    flex: 1,
    marginRight: 10,
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  headerSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  closeButton: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  closeText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  scrollBody: {
    paddingTop: 14,
    paddingBottom: 12,
    gap: 14,
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  recipeCard: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 8,
  },
  recipeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recipePill: {
    backgroundColor: COLORS.surface,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recipePillText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  qualityRow: {
    flexDirection: 'row',
    gap: 10,
  },
  qualityCard: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 12,
    gap: 4,
  },
  qualityCardActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
  },
  qualityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  qualityTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  qualityTitleActive: {
    color: COLORS.white,
  },
  qualityBadge: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  qualityBadgeBest: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
    backgroundColor: COLORS.accent,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  qualityDims: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  qualityHint: {
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 15,
  },
  primaryButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  renderingBox: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 10,
    gap: 12,
  },
  percentText: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '900',
  },
  progressTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
    borderRadius: 999,
  },
  stageText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  renderHint: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  cancelButton: {
    marginTop: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 22,
    paddingVertical: 11,
  },
  cancelButtonText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.55,
  },
  successBox: {
    gap: 12,
  },
  successBanner: {
    backgroundColor: 'rgba(46, 204, 113, 0.14)',
    borderColor: COLORS.success,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  successBadge: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  successPath: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  playerCenter: {
    alignItems: 'center',
    gap: 8,
  },
  videoFrame: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  videoFill: {
    width: '100%',
    height: '100%',
  },
  playToggleBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  playToggleText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  metaRow: {
    alignItems: 'center',
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: 'rgba(255, 82, 82, 0.1)',
    borderWidth: 1,
    borderColor: COLORS.danger,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  errorTitle: {
    color: COLORS.danger,
    fontSize: 16,
    fontWeight: '800',
  },
  errorBody: {
    color: COLORS.textPrimary,
    fontSize: 13,
    lineHeight: 19,
  },
  retryButton: {
    flex: 1,
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
