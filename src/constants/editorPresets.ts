import {
  AspectRatio,
  EditorTab,
  EffectType,
  TextAlignment,
  TransitionType,
} from '../types/project';
import { TextOverlayStyle, TextPosition } from '../types/template';

export const DEFAULT_PHOTO_DURATION_SEC = 3;

export const EDITOR_TABS: ReadonlyArray<{
  key: EditorTab;
  label: string;
}> = [
  { key: 'slots', label: 'Slots' },
  { key: 'music', label: 'Music' },
  { key: 'transitions', label: 'Transitions' },
  { key: 'effects', label: 'Effects' },
  { key: 'text', label: 'Text' },
];

export const TRANSITION_OPTIONS: ReadonlyArray<{
  key: TransitionType;
  label: string;
}> = [
  { key: 'none', label: 'None' },
  { key: 'fade', label: 'Fade' },
  { key: 'slideLeft', label: 'Slide' },
  { key: 'slideUp', label: 'Slide Up' },
  { key: 'zoomIn', label: 'Zoom In' },
  { key: 'zoomOut', label: 'Zoom Out' },
  { key: 'blur', label: 'Blur' },
  { key: 'smoothMotion', label: 'Smooth Motion' },
  { key: 'wipe', label: 'Wipe' },
  { key: 'flash', label: 'Flash' },
];

export const EFFECT_OPTIONS: ReadonlyArray<{
  key: EffectType;
  label: string;
}> = [
  { key: 'none', label: 'Original' },
  { key: 'cinematic', label: 'Cinematic' },
  { key: 'glow', label: 'Glow' },
  { key: 'lightLeak', label: 'Light Leak' },
  { key: 'vintage', label: 'Vintage' },
  { key: 'flash', label: 'Flash' },
  { key: 'warm', label: 'Warm' },
  { key: 'cool', label: 'Cool' },
  { key: 'bw', label: 'B&W' },
  { key: 'vibrant', label: 'Vibrant' },
];

export const TEXT_STYLE_OPTIONS: ReadonlyArray<{
  key: TextOverlayStyle;
  label: string;
}> = [
  { key: 'boldReel', label: 'Bold Reel' },
  { key: 'cinematicSerif', label: 'Serif' },
  { key: 'neonGlow', label: 'Neon Glow' },
  { key: 'minimalTag', label: 'Minimal' },
  { key: 'festivePop', label: 'Festive' },
];

export const TEXT_COLOR_SWATCHES: ReadonlyArray<string> = [
  '#FFFFFF',
  '#FFE4E6',
  '#FDE047',
  '#00E5FF',
  '#FF3D6E',
  '#A7F3D0',
  '#FEF3C7',
];

export const TEXT_SIZE_OPTIONS: ReadonlyArray<{
  label: string;
  size: number;
}> = [
  { label: 'S', size: 15 },
  { label: 'M', size: 20 },
  { label: 'L', size: 25 },
];

export const TEXT_ALIGNMENT_OPTIONS: ReadonlyArray<{
  key: TextAlignment;
  label: string;
}> = [
  { key: 'left', label: 'Left' },
  { key: 'center', label: 'Center' },
  { key: 'right', label: 'Right' },
];

export const TEXT_POSITION_OPTIONS: ReadonlyArray<{
  key: TextPosition;
  label: string;
}> = [
  { key: 'top', label: 'Top' },
  { key: 'center', label: 'Middle' },
  { key: 'bottom', label: 'Bottom' },
];

export const TEXT_BACKGROUND_OPTIONS: ReadonlyArray<{
  key: string | null;
  label: string;
}> = [
  { key: null, label: 'Auto' },
  { key: 'none', label: 'None' },
  { key: 'rgba(12, 14, 24, 0.72)', label: 'Dark' },
  { key: 'rgba(255, 45, 133, 0.78)', label: 'Pink' },
  { key: 'rgba(14, 165, 233, 0.76)', label: 'Blue' },
  { key: 'rgba(255, 255, 255, 0.86)', label: 'White' },
];

export const ASPECT_RATIO_OPTIONS: ReadonlyArray<{
  key: AspectRatio;
  label: string;
}> = [
  { key: '9:16', label: '9:16' },
  { key: '16:9', label: '16:9' },
  { key: '1:1', label: '1:1' },
];
