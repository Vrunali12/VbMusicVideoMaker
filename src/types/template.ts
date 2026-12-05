import { ImageSourcePropType } from 'react-native';
import {
  AspectRatio,
  EffectType,
  MusicCategory,
  SlotAcceptedType,
  TransitionType,
} from './project';

export type TemplateCategory =
  | 'All'
  | 'Favorites'
  | 'Trending'
  | 'Love'
  | 'Birthday'
  | 'Couple'
  | 'Friends'
  | 'Cinematic'
  | 'Travel'
  | 'Festival'
  | 'Instagram Reels Style'
  | 'Aesthetic';

export type TextOverlayStyle =
  | 'boldReel'
  | 'cinematicSerif'
  | 'neonGlow'
  | 'minimalTag'
  | 'festivePop';

export type TextAnimationType = 'fadeUp' | 'popIn' | 'slideIn' | 'typeReveal';

export type TextPosition = 'top' | 'center' | 'bottom';

export interface TemplateSlot {
  id: string;
  index: number;
  label: string;
  acceptedType: SlotAcceptedType;
  durationSec: number;
  transition: TransitionType;
  effect: EffectType;
}

export interface TemplateTextOverlay {
  id: string;
  defaultText: string;
  style: TextOverlayStyle;
  animation: TextAnimationType;
  position: TextPosition;
  startTimeSec: number;
  endTimeSec: number;
  color: string;
}

export interface TemplateMusicPreset {
  id: string;
  title: string;
  artist: string;
  mood: string;
  recommendedCategory: Exclude<MusicCategory, 'All'>;
  bpm: number;
  defaultVolume: number;
  fadeOut: boolean;
}

export interface TemplateRenderConfig {
  width: number;
  height: number;
  fps: number;
  bitrateMbps: number;
  allowTransitionChange: boolean;
  allowEffectChange: boolean;
  allowMusicChange: boolean;
  allowTextEdit: boolean;
}

export interface VideoTemplate {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<TemplateCategory, 'All' | 'Favorites'>;
  tags: ReadonlyArray<Exclude<TemplateCategory, 'All' | 'Favorites'>>;
  isTrending?: boolean;
  isFeatured?: boolean;
  thumbnail: ImageSourcePropType;
  accentColor: string;
  secondaryColor: string;
  badgeText: string;
  headlineSample: string;
  aspectRatio: AspectRatio;
  slots: ReadonlyArray<TemplateSlot>;
  textOverlays: ReadonlyArray<TemplateTextOverlay>;
  defaultMusic: TemplateMusicPreset;
  renderConfig: TemplateRenderConfig;
}
