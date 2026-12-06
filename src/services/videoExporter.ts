import {
  EmitterSubscription,
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import {
  AspectRatio,
  EffectType,
  MediaKind,
  TemplateProject,
  TextAlignment,
  TransitionType,
} from '../types/project';
import { TextOverlayStyle, TextPosition } from '../types/template';
import { clampNumber, sortOverlaysByZIndex } from '../utils/textLayerLayout';

export type ExportQuality = '720p' | '1080p';

export interface ExportProgressEvent {
  progress: number;
  stage: string;
}

export interface ExportSlotPayload {
  mediaKind: MediaKind;
  mediaUri: string;
  durationSec: number;
  transition: TransitionType;
  effect: EffectType;
}

export interface ExportMusicPayload {
  rawResourceName?: string;
  customUri?: string;
  volume: number;
  fadeIn: boolean;
  fadeOut: boolean;
}

export interface ExportTextOverlayPayload {
  id: string;
  text: string;
  style: TextOverlayStyle;
  position: TextPosition;
  alignment: TextAlignment;
  color: string;
  backgroundColor: string | null;
  fontSize: number;
  x: number;
  y: number;
  zIndex: number;
  startTimeSec: number;
  endTimeSec: number;
}

export interface NativeExportConfig {
  title: string;
  width: number;
  height: number;
  fps: number;
  slots: ExportSlotPayload[];
  music: ExportMusicPayload | null;
  textOverlays: ExportTextOverlayPayload[];
}

export interface ExportedVideoResult {
  uri: string;
  filePath: string;
  fileName: string;
  title: string;
  width: number;
  height: number;
  durationSec: number;
  fileSizeBytes: number;
}

interface NativeVbVideoExporterModule {
  exportTemplateVideo(config: NativeExportConfig): Promise<ExportedVideoResult>;
  cancelExport(): Promise<boolean>;
  shareExportedVideo(uri: string, title?: string): Promise<boolean>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

const nativeExporter = NativeModules.VbVideoExporterModule as
  | NativeVbVideoExporterModule
  | undefined;

let cachedExportEmitter: NativeEventEmitter | null = null;

function getExportEmitter(): NativeEventEmitter | null {
  if (Platform.OS !== 'android' || !nativeExporter) {
    return null;
  }
  if (!cachedExportEmitter) {
    cachedExportEmitter = new NativeEventEmitter(nativeExporter);
  }
  return cachedExportEmitter;
}

export function getExportDimensions(
  aspectRatio: AspectRatio,
  quality: ExportQuality,
): { width: number; height: number } {
  const shortSide = quality === '1080p' ? 1080 : 720;
  const longSide = quality === '1080p' ? 1920 : 1280;

  switch (aspectRatio) {
    case '16:9':
      return { width: longSide, height: shortSide };
    case '1:1':
      return { width: shortSide, height: shortSide };
    case '9:16':
    default:
      return { width: shortSide, height: longSide };
  }
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 MB';
  }
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`;
}

export function buildExportConfig(
  project: TemplateProject,
  quality: ExportQuality,
): NativeExportConfig {
  const missingSlot = project.slots.find(item => !item.media);
  if (missingSlot) {
    throw new Error(
      `Please fill ${missingSlot.slot.label} before exporting MP4.`,
    );
  }

  const { width, height } = getExportDimensions(
    project.template.aspectRatio,
    quality,
  );

  const slots: ExportSlotPayload[] = project.slots.map(item => ({
    mediaKind: item.media!.kind,
    mediaUri: item.media!.uri,
    durationSec: item.slot.durationSec,
    transition: item.slot.transition,
    effect: item.slot.effect,
  }));

  let music: ExportMusicPayload | null = null;
  if (project.music) {
    music = {
      rawResourceName:
        project.music.sourceType === 'sample'
          ? project.music.rawResourceName
          : undefined,
      customUri:
        project.music.sourceType === 'device' ? project.music.uri : undefined,
      volume: project.music.volume,
      fadeIn: Boolean(project.music.fadeIn),
      fadeOut: project.music.fadeOut,
    };
  }

  const textOverlays: ExportTextOverlayPayload[] = sortOverlaysByZIndex(
    project.textOverlays,
  )
    .filter(item => item.visible !== false && item.text.trim().length > 0)
    .map(item => ({
      id: item.id,
      text: item.text,
      style: item.style,
      position: item.position,
      alignment: item.alignment,
      color: item.color,
      backgroundColor: item.backgroundColor ?? null,
      fontSize: item.fontSize,
      x: clampNumber(item.x, 0.04, 0.96),
      y: clampNumber(item.y, 0.04, 0.96),
      zIndex: item.zIndex,
      startTimeSec: item.startTimeSec,
      endTimeSec: item.endTimeSec,
    }));

  return {
    title: project.template.title,
    width,
    height,
    fps: Math.min(30, Math.max(24, project.template.renderConfig.fps || 30)),
    slots,
    music,
    textOverlays,
  };
}

export async function ensureExportStoragePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  const apiLevel =
    typeof Platform.Version === 'number'
      ? Platform.Version
      : parseInt(String(Platform.Version), 10) || 30;
  if (apiLevel >= 29) {
    return true;
  }

  const granted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
  );
  if (granted) {
    return true;
  }

  const status = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    {
      title: 'Storage Permission Required',
      message:
        'VB Music Video Maker needs storage permission to save rendered MP4 videos to your Gallery.',
      buttonPositive: 'Allow',
      buttonNegative: 'Cancel',
    },
  );
  return status === PermissionsAndroid.RESULTS.GRANTED;
}

export function subscribeExportProgress(
  listener: (event: ExportProgressEvent) => void,
): EmitterSubscription | null {
  const emitter = getExportEmitter();
  if (!emitter) {
    return null;
  }
  return emitter.addListener('VbVideoExportProgress', (raw: Object) => {
    const evt = raw as Partial<ExportProgressEvent> | null;
    listener({
      progress: typeof evt?.progress === 'number' ? evt.progress : 0,
      stage: typeof evt?.stage === 'string' ? evt.stage : 'Rendering...',
    });
  });
}

export async function exportTemplateVideo(
  project: TemplateProject,
  quality: ExportQuality,
): Promise<ExportedVideoResult> {
  if (Platform.OS !== 'android' || !nativeExporter) {
    throw new Error('Native Android MP4 exporter module is unavailable.');
  }

  const hasPermission = await ensureExportStoragePermission();
  if (!hasPermission) {
    throw new Error(
      'Storage permission was denied. Please grant storage access in Android settings to save to Gallery.',
    );
  }

  const config = buildExportConfig(project, quality);
  return nativeExporter.exportTemplateVideo(config);
}

export async function cancelVideoExport(): Promise<boolean> {
  if (Platform.OS !== 'android' || !nativeExporter) {
    return false;
  }
  return nativeExporter.cancelExport();
}

export async function shareExportedVideo(
  uri: string,
  title?: string,
): Promise<boolean> {
  if (Platform.OS !== 'android' || !nativeExporter) {
    throw new Error('Native Android share is unavailable on this platform.');
  }
  return nativeExporter.shareExportedVideo(uri, title);
}
