import { AspectRatio, EditorTab, EffectType, TransitionType } from '../types/project';

export const DEFAULT_PHOTO_DURATION_SEC = 3;

export const EDITOR_TABS: ReadonlyArray<{
  key: EditorTab;
  label: string;
  badge?: string;
}> = [
  { key: 'photos', label: 'Photos' },
  { key: 'music', label: 'Music', badge: 'Next' },
  { key: 'transitions', label: 'Transitions', badge: 'Soon' },
  { key: 'effects', label: 'Effects', badge: 'Soon' },
  { key: 'timing', label: 'Timing', badge: 'Soon' },
];

export const TRANSITION_OPTIONS: ReadonlyArray<{
  key: TransitionType;
  label: string;
}> = [
  { key: 'none', label: 'None' },
  { key: 'fade', label: 'Fade' },
  { key: 'slideLeft', label: 'Slide' },
  { key: 'zoomIn', label: 'Zoom' },
  { key: 'wipe', label: 'Wipe' },
];

export const EFFECT_OPTIONS: ReadonlyArray<{
  key: EffectType;
  label: string;
}> = [
  { key: 'none', label: 'Original' },
  { key: 'warm', label: 'Warm' },
  { key: 'cool', label: 'Cool' },
  { key: 'bw', label: 'B&W' },
  { key: 'vintage', label: 'Vintage' },
  { key: 'vibrant', label: 'Vibrant' },
];

export const ASPECT_RATIO_OPTIONS: ReadonlyArray<{
  key: AspectRatio;
  label: string;
}> = [
  { key: '9:16', label: '9:16' },
  { key: '16:9', label: '16:9' },
  { key: '1:1', label: '1:1' },
];
