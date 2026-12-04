import { EffectType, TransitionType } from '../types/project';
import { VideoTemplate } from '../types/template';

export interface TemplateSlotSummary {
  photoCount: number;
  videoCount: number;
  anyCount: number;
  totalSlots: number;
  totalDurationSec: number;
  slotLabel: string;
  uniqueTransitions: TransitionType[];
  uniqueEffects: EffectType[];
}

const TRANSITION_LABELS: Record<TransitionType, string> = {
  none: 'Cut',
  fade: 'Fade',
  slideLeft: 'Slide',
  slideUp: 'Slide Up',
  zoomIn: 'Zoom In',
  zoomOut: 'Zoom Out',
  blur: 'Blur',
  smoothMotion: 'Smooth Motion',
  wipe: 'Wipe',
  flash: 'Flash',
};

const EFFECT_LABELS: Record<EffectType, string> = {
  none: 'Original',
  cinematic: 'Cinematic',
  glow: 'Glow',
  lightLeak: 'Light Leak',
  vintage: 'Vintage',
  flash: 'Flash',
  warm: 'Warm',
  cool: 'Cool',
  bw: 'B&W',
  vibrant: 'Vibrant',
};

export function formatTransitionLabel(transition: TransitionType): string {
  return TRANSITION_LABELS[transition];
}

export function formatEffectLabel(effect: EffectType): string {
  return EFFECT_LABELS[effect];
}

export function getTemplateSummary(template: VideoTemplate): TemplateSlotSummary {
  let photoCount = 0;
  let videoCount = 0;
  let anyCount = 0;
  let totalDurationSec = 0;
  const transitionSet = new Set<TransitionType>();
  const effectSet = new Set<EffectType>();

  for (const slot of template.slots) {
    if (slot.acceptedType === 'photo') {
      photoCount += 1;
    } else if (slot.acceptedType === 'video') {
      videoCount += 1;
    } else {
      anyCount += 1;
    }
    totalDurationSec += slot.durationSec;
    if (slot.transition !== 'none') {
      transitionSet.add(slot.transition);
    }
    if (slot.effect !== 'none') {
      effectSet.add(slot.effect);
    }
  }

  const parts: string[] = [];
  if (photoCount > 0) {
    parts.push(`${photoCount} ${photoCount === 1 ? 'Photo' : 'Photos'}`);
  }
  if (videoCount > 0) {
    parts.push(`${videoCount} ${videoCount === 1 ? 'Video' : 'Videos'}`);
  }
  if (anyCount > 0) {
    parts.push(`${anyCount} Clips`);
  }

  return {
    photoCount,
    videoCount,
    anyCount,
    totalSlots: template.slots.length,
    totalDurationSec: Number(totalDurationSec.toFixed(1)),
    slotLabel: parts.join(' + '),
    uniqueTransitions: Array.from(transitionSet),
    uniqueEffects: Array.from(effectSet),
  };
}
