import {
  errorCodes,
  isErrorWithCode,
  keepLocalCopy,
  pick,
  types,
} from '@react-native-documents/picker';
import { MusicTrack } from '../types/project';
import { getDeviceAudioMetadata } from './audioPreview';

export interface PickDeviceAudioResult {
  cancelled: boolean;
  track: MusicTrack | null;
  error?: string;
}

const SUPPORTED_AUDIO_EXTENSIONS = new Set([
  'mp3',
  'm4a',
  'aac',
  'wav',
  'ogg',
  'flac',
  'opus',
]);

function getExtension(nameOrUri?: string | null): string {
  if (!nameOrUri) {
    return '';
  }
  const clean = nameOrUri.split('?')[0];
  const dot = clean.lastIndexOf('.');
  if (dot < 0 || dot === clean.length - 1) {
    return '';
  }
  return clean.slice(dot + 1).toLowerCase();
}

export function isSupportedAudioFormat(
  mimeType?: string | null,
  fileName?: string | null,
): boolean {
  const mime = mimeType?.toLowerCase() ?? '';
  if (mime.startsWith('audio/')) {
    return true;
  }
  const ext = getExtension(fileName);
  return SUPPORTED_AUDIO_EXTENSIONS.has(ext);
}

function stripFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

export async function pickDeviceAudioTrack(
  defaultVolume: number = 0.85,
  defaultFadeOut: boolean = true,
): Promise<PickDeviceAudioResult> {
  try {
    const [picked] = await pick({
      type: [types.audio],
      mode: 'import',
    });

    if (!picked?.uri) {
      return {
        cancelled: false,
        track: null,
        error: 'No audio file URI was returned by the picker.',
      };
    }

    const fileName = picked.name ?? 'Custom Audio.mp3';
    if (!isSupportedAudioFormat(picked.type, fileName)) {
      return {
        cancelled: false,
        track: null,
        error:
          'Unsupported audio format. Please choose an MP3, M4A, AAC, WAV, OGG, or FLAC audio file.',
      };
    }

    let playableUri = picked.uri;
    try {
      const [localCopy] = await keepLocalCopy({
        files: [{ uri: picked.uri, fileName }],
        destination: 'cachesDirectory',
      });
      if (localCopy.status === 'success') {
        playableUri = localCopy.localUri;
      }
    } catch {
      // Fallback to content:// URI if keepLocalCopy is not needed or unavailable
    }

    let metadata;
    try {
      metadata = await getDeviceAudioMetadata(playableUri);
    } catch {
      return {
        cancelled: false,
        track: null,
        error:
          'Unable to read this audio file. Please choose a valid MP3, M4A, AAC, or WAV track on your phone.',
      };
    }

    if (!Number.isFinite(metadata.durationSec) || metadata.durationSec <= 0) {
      return {
        cancelled: false,
        track: null,
        error:
          'The selected audio file appears empty or unreadable. Please choose another track.',
      };
    }

    const cleanTitle = metadata.title?.trim();
    const displayTitle =
      cleanTitle && cleanTitle.length > 0
        ? cleanTitle
        : stripFileExtension(fileName);

    const track: MusicTrack = {
      id: `device_${Date.now()}`,
      title: displayTitle,
      artist: metadata.artist?.trim() || fileName,
      mood: metadata.mimeType?.replace('audio/', '').toUpperCase() || 'Custom File',
      uri: playableUri,
      sourceType: 'device',
      durationSec: metadata.durationSec,
      startOffsetSec: 0,
      volume: defaultVolume,
      fadeIn: false,
      fadeOut: defaultFadeOut,
    };

    return { cancelled: false, track };
  } catch (err) {
    if (isErrorWithCode(err) && err.code === errorCodes.OPERATION_CANCELED) {
      return { cancelled: true, track: null };
    }

    const message =
      err instanceof Error
        ? err.message
        : 'Unable to import the selected audio file.';
    return { cancelled: false, track: null, error: message };
  }
}
