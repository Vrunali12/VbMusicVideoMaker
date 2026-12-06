import {
  Asset,
  launchImageLibrary,
  MediaType,
} from 'react-native-image-picker';
import { MediaAsset, MediaKind, SlotAcceptedType } from '../types/project';
import { isMediaCompatibleWithSlot } from '../utils/projectValidation';

export interface PickMediaResult {
  cancelled: boolean;
  assets: MediaAsset[];
  rejectedCount: number;
  error?: string;
}

const SUPPORTED_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'heic',
  'heif',
]);

const SUPPORTED_VIDEO_EXTENSIONS = new Set([
  'mp4',
  'mov',
  'm4v',
  'mkv',
  'webm',
  '3gp',
]);

const UNSUPPORTED_IMAGE_MIME_TYPES = new Set(['image/gif', 'image/svg+xml']);

function buildAssetId(index: number): string {
  return `media_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 7)}`;
}

function getFileExtension(fileName?: string, uri?: string): string {
  const source = fileName || uri || '';
  const clean = source.split('?')[0];
  const lastDot = clean.lastIndexOf('.');
  if (lastDot < 0 || lastDot === clean.length - 1) {
    return '';
  }
  return clean.slice(lastDot + 1).toLowerCase();
}

export function inferMediaKind(asset: Asset): MediaKind | null {
  const mime = asset.type?.toLowerCase() ?? '';
  if (mime.startsWith('video/')) {
    return 'video';
  }
  if (mime.startsWith('image/')) {
    if (UNSUPPORTED_IMAGE_MIME_TYPES.has(mime)) {
      return null;
    }
    return 'photo';
  }

  const ext = getFileExtension(asset.fileName, asset.uri);
  if (SUPPORTED_VIDEO_EXTENSIONS.has(ext)) {
    return 'video';
  }
  if (SUPPORTED_IMAGE_EXTENSIONS.has(ext)) {
    return 'photo';
  }

  if (typeof asset.duration === 'number' && asset.duration > 0) {
    return 'video';
  }

  return null;
}

export function validatePickedAsset(
  asset: Asset,
  acceptedType: SlotAcceptedType,
  index: number = 0,
): { asset: MediaAsset | null; reason?: string } {
  if (!asset.uri) {
    return { asset: null, reason: 'Missing media file URI.' };
  }

  const kind = inferMediaKind(asset);
  if (!kind) {
    return {
      asset: null,
      reason: 'Unsupported media format. Please choose JPG, PNG, WebP, or MP4.',
    };
  }

  if (!isMediaCompatibleWithSlot(kind, acceptedType)) {
    return {
      asset: null,
      reason:
        acceptedType === 'video'
          ? 'This slot requires a video clip.'
          : 'This slot requires a photo.',
    };
  }

  if (kind === 'video' && asset.duration !== undefined && asset.duration <= 0) {
    return {
      asset: null,
      reason: 'Selected video appears empty or unreadable.',
    };
  }

  return {
    asset: {
      id: buildAssetId(index),
      uri: asset.uri,
      fileName:
        asset.fileName ??
        (kind === 'video' ? `Video ${index + 1}.mp4` : `Photo ${index + 1}.jpg`),
      kind,
      mimeType: asset.type,
      width: asset.width,
      height: asset.height,
      durationSec: asset.duration,
    },
  };
}

function mapAcceptedTypeToPickerMediaType(
  acceptedType: SlotAcceptedType,
): MediaType {
  if (acceptedType === 'any') {
    return 'mixed';
  }
  return acceptedType;
}

/**
 * Opens the Android/iOS gallery picker for a single slot or bulk slot filling,
 * validating media type and format against the template slot requirements.
 */
export async function pickMediaForSlots(
  acceptedType: SlotAcceptedType,
  selectionLimit: number = 1,
): Promise<PickMediaResult> {
  let response;
  try {
    response = await launchImageLibrary({
      mediaType: mapAcceptedTypeToPickerMediaType(acceptedType),
      selectionLimit,
      quality: 1,
      videoQuality: 'high',
      includeExtra: true,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to open device media gallery.';
    return {
      cancelled: false,
      assets: [],
      rejectedCount: 0,
      error: message,
    };
  }

  if (response.didCancel) {
    return { cancelled: true, assets: [], rejectedCount: 0 };
  }

  if (response.errorCode) {
    return {
      cancelled: false,
      assets: [],
      rejectedCount: 0,
      error:
        response.errorMessage ??
        `Unable to open gallery (${response.errorCode}).`,
    };
  }

  const rawAssets = response.assets ?? [];
  const validAssets: MediaAsset[] = [];
  let rejectedCount = 0;
  let lastReason: string | undefined;

  rawAssets.forEach((raw, index) => {
    const validated = validatePickedAsset(raw, acceptedType, index);
    if (validated.asset) {
      validAssets.push(validated.asset);
    } else {
      rejectedCount += 1;
      lastReason = validated.reason;
    }
  });

  return {
    cancelled: false,
    assets: validAssets,
    rejectedCount,
    error:
      validAssets.length === 0 && lastReason
        ? lastReason
        : undefined,
  };
}
