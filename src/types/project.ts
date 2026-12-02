/**
 * Core data models for VB Music Video Maker.
 * Designed to support multi-photo selection, timing, music, transitions,
 * visual effects, live preview, and MP4 export without backend dependencies.
 */

export type TransitionType = 'none' | 'fade' | 'slideLeft' | 'zoomIn' | 'wipe';

export type EffectType = 'none' | 'warm' | 'cool' | 'bw' | 'vintage' | 'vibrant';

export type AspectRatio = '9:16' | '16:9' | '1:1';

export type EditorTab = 'photos' | 'music' | 'transitions' | 'effects' | 'timing';

export interface PhotoItem {
  id: string;
  uri: string;
  fileName: string;
  width?: number;
  height?: number;
  /** Display duration in seconds for this slide. */
  durationSec: number;
  /** Transition applied when entering this slide. */
  transition: TransitionType;
  /** Color/visual filter applied to this slide. */
  effect: EffectType;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist?: string;
  uri: string;
  sourceType: 'sample' | 'device';
  durationSec: number;
  /** Start trim position inside the audio track (seconds). */
  startOffsetSec: number;
  /** Audio volume from 0.0 to 1.0. */
  volume: number;
  fadeOut: boolean;
}

export interface VideoProject {
  photos: PhotoItem[];
  selectedPhotoId: string | null;
  music: MusicTrack | null;
  defaultPhotoDurationSec: number;
  aspectRatio: AspectRatio;
}
