/**
 * Core data models for VB Music Video Maker.
 * Strictly template-based: every project is bound to a VideoTemplate recipe
 * with typed photo/video slots, transitions, effects, text overlays, and music.
 */

import type {
  TemplateSlot,
  TemplateTextOverlay,
  TextOverlayStyle,
  TextPosition,
  VideoTemplate,
} from './template';

export type TransitionType =
  | 'none'
  | 'fade'
  | 'slideLeft'
  | 'slideUp'
  | 'zoomIn'
  | 'zoomOut'
  | 'blur'
  | 'smoothMotion'
  | 'wipe'
  | 'flash';

export type EffectType =
  | 'none'
  | 'cinematic'
  | 'glow'
  | 'lightLeak'
  | 'vintage'
  | 'flash'
  | 'warm'
  | 'cool'
  | 'bw'
  | 'vibrant';

export type AspectRatio = '9:16' | '16:9' | '1:1';

export type MediaKind = 'photo' | 'video';

export type SlotAcceptedType = MediaKind | 'any';

export type EditorTab = 'slots' | 'music' | 'transitions' | 'effects' | 'text';

export type TextAlignment = 'left' | 'center' | 'right';

export interface MediaAsset {
  id: string;
  uri: string;
  fileName: string;
  kind: MediaKind;
  mimeType?: string;
  width?: number;
  height?: number;
  durationSec?: number;
}

export interface TemplateSlotState {
  slot: TemplateSlot;
  media: MediaAsset | null;
}

export interface EditableTextOverlay extends TemplateTextOverlay {
  text: string;
  fontSize: number;
  alignment: TextAlignment;
  style: TextOverlayStyle;
  position: TextPosition;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist?: string;
  mood?: string;
  bpm?: number;
  uri: string;
  rawResourceName?: string;
  sourceType: 'sample' | 'device';
  durationSec: number;
  startOffsetSec: number;
  volume: number;
  fadeOut: boolean;
}

export interface TemplateProject {
  template: VideoTemplate;
  slots: TemplateSlotState[];
  selectedSlotId: string;
  selectedOverlayId: string | null;
  textOverlays: EditableTextOverlay[];
  music: MusicTrack | null;
}
