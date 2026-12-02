import { AspectRatio, EffectType, TransitionType } from './project';

export type TemplateCategory =
  | 'All'
  | 'Trending'
  | 'Birthday'
  | 'Love'
  | 'Travel'
  | 'Festival';

export interface VideoTemplate {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<TemplateCategory, 'All'>;
  isTrending?: boolean;
  recommendedPhotos: number;
  defaultDurationSec: number;
  aspectRatio: AspectRatio;
  transition: TransitionType;
  effect: EffectType;
  /** Primary visual gradient/accent palette for the template preview card. */
  accentColor: string;
  secondaryColor: string;
  badgeText: string;
  glyph: string;
}
