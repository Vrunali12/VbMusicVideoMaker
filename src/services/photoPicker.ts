import { Asset, launchImageLibrary } from 'react-native-image-picker';
import { DEFAULT_PHOTO_DURATION_SEC } from '../constants/editorPresets';
import { PhotoItem } from '../types/project';

export interface PickPhotosResult {
  cancelled: boolean;
  photos: PhotoItem[];
  error?: string;
}

function buildPhotoId(index: number): string {
  return `photo_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 7)}`;
}

function mapAssetToPhotoItem(
  asset: Asset,
  index: number,
  defaultDurationSec: number,
): PhotoItem | null {
  if (!asset.uri) {
    return null;
  }

  return {
    id: buildPhotoId(index),
    uri: asset.uri,
    fileName: asset.fileName ?? `Photo ${index + 1}`,
    width: asset.width,
    height: asset.height,
    durationSec: defaultDurationSec,
    transition: 'fade',
    effect: 'none',
  };
}

/**
 * Opens the native Android/iOS multi-photo picker and maps selected assets
 * into PhotoItem records for the editor timeline.
 */
export async function pickGalleryPhotos(
  defaultDurationSec: number = DEFAULT_PHOTO_DURATION_SEC,
): Promise<PickPhotosResult> {
  const response = await launchImageLibrary({
    mediaType: 'photo',
    selectionLimit: 0,
    quality: 1,
    includeExtra: false,
  });

  if (response.didCancel) {
    return { cancelled: true, photos: [] };
  }

  if (response.errorCode) {
    return {
      cancelled: false,
      photos: [],
      error:
        response.errorMessage ??
        `Unable to open gallery (${response.errorCode}).`,
    };
  }

  const photos = (response.assets ?? [])
    .map((asset, index) => mapAssetToPhotoItem(asset, index, defaultDurationSec))
    .filter((item): item is PhotoItem => item !== null);

  return { cancelled: false, photos };
}
