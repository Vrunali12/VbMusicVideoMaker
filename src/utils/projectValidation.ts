import { createDefaultMusicForTemplate } from '../data/sampleMusic';
import {
  EditableTextOverlay,
  MediaKind,
  SlotAcceptedType,
  TemplateProject,
  TemplateSlotState,
} from '../types/project';
import { TextOverlayStyle, VideoTemplate } from '../types/template';
import { positionPresetToNormalizedY } from './textLayerLayout';

export interface SlotValidationSummary {
  totalSlots: number;
  filledCount: number;
  missingCount: number;
  isComplete: boolean;
  emptyPhotoSlotIds: string[];
  emptyVideoSlotIds: string[];
  emptyAnySlotIds: string[];
  totalDurationSec: number;
  statusLabel: string;
  missingSummary: string | null;
}

function getDefaultFontSizeForStyle(style: TextOverlayStyle): number {
  switch (style) {
    case 'minimalTag':
      return 15;
    case 'cinematicSerif':
      return 20;
    case 'boldReel':
    case 'neonGlow':
    case 'festivePop':
      return 22;
  }
}

export function createProjectFromTemplate(
  template: VideoTemplate,
): TemplateProject {
  const slots: TemplateSlotState[] = template.slots.map(slot => ({
    slot: { ...slot },
    media: null,
  }));

  const textOverlays: EditableTextOverlay[] = template.textOverlays.map(
    (overlay, index) => ({
      ...overlay,
      text: overlay.defaultText,
      fontSize: getDefaultFontSizeForStyle(overlay.style),
      alignment: 'center',
      x: 0.5,
      y: positionPresetToNormalizedY(overlay.position),
      visible: true,
      zIndex: index,
      backgroundColor: null,
    }),
  );

  return {
    template,
    slots,
    selectedSlotId: slots[0]?.slot.id ?? '',
    selectedOverlayId: textOverlays[0]?.id ?? null,
    textOverlays,
    music: createDefaultMusicForTemplate(template),
  };
}

export function isMediaCompatibleWithSlot(
  mediaKind: MediaKind,
  acceptedType: SlotAcceptedType,
): boolean {
  return acceptedType === 'any' || acceptedType === mediaKind;
}

export function validateTemplateSlots(
  slots: ReadonlyArray<TemplateSlotState>,
): SlotValidationSummary {
  let filledCount = 0;
  let totalDurationSec = 0;
  const emptyPhotoSlotIds: string[] = [];
  const emptyVideoSlotIds: string[] = [];
  const emptyAnySlotIds: string[] = [];
  const missingLabels: string[] = [];

  for (const item of slots) {
    totalDurationSec += item.slot.durationSec;

    if (item.media) {
      filledCount += 1;
      continue;
    }

    if (item.slot.acceptedType === 'photo') {
      emptyPhotoSlotIds.push(item.slot.id);
      missingLabels.push(`#${item.slot.index} Photo`);
    } else if (item.slot.acceptedType === 'video') {
      emptyVideoSlotIds.push(item.slot.id);
      missingLabels.push(`#${item.slot.index} Video`);
    } else {
      emptyAnySlotIds.push(item.slot.id);
      missingLabels.push(`#${item.slot.index} Clip`);
    }
  }

  const totalSlots = slots.length;
  const missingCount = totalSlots - filledCount;
  const isComplete = totalSlots > 0 && missingCount === 0;

  let statusLabel: string;
  if (isComplete) {
    statusLabel = `All ${totalSlots} slots ready ✓`;
  } else {
    const neededParts: string[] = [];
    if (emptyPhotoSlotIds.length > 0) {
      neededParts.push(
        `${emptyPhotoSlotIds.length} ${emptyPhotoSlotIds.length === 1 ? 'Photo' : 'Photos'}`,
      );
    }
    if (emptyVideoSlotIds.length > 0) {
      neededParts.push(
        `${emptyVideoSlotIds.length} ${emptyVideoSlotIds.length === 1 ? 'Video' : 'Videos'}`,
      );
    }
    if (emptyAnySlotIds.length > 0) {
      neededParts.push(
        `${emptyAnySlotIds.length} ${emptyAnySlotIds.length === 1 ? 'Clip' : 'Clips'}`,
      );
    }
    statusLabel = `${filledCount}/${totalSlots} filled · Need ${neededParts.join(', ')}`;
  }

  const missingSummary =
    missingLabels.length > 0
      ? `Missing: ${missingLabels.slice(0, 4).join(', ')}${missingLabels.length > 4 ? ` +${missingLabels.length - 4} more` : ''}`
      : null;

  return {
    totalSlots,
    filledCount,
    missingCount,
    isComplete,
    emptyPhotoSlotIds,
    emptyVideoSlotIds,
    emptyAnySlotIds,
    totalDurationSec: Number(totalDurationSec.toFixed(1)),
    statusLabel,
    missingSummary,
  };
}

export function getNextEmptySlotId(
  slots: ReadonlyArray<TemplateSlotState>,
  afterSlotId?: string,
): string | null {
  if (slots.length === 0) {
    return null;
  }

  const startIndex = afterSlotId
    ? Math.max(
        0,
        slots.findIndex(item => item.slot.id === afterSlotId) + 1,
      )
    : 0;

  for (let i = startIndex; i < slots.length; i += 1) {
    if (!slots[i].media) {
      return slots[i].slot.id;
    }
  }

  for (let i = 0; i < startIndex; i += 1) {
    if (!slots[i].media) {
      return slots[i].slot.id;
    }
  }

  return null;
}

export function hasUnsavedEditorChanges(project: TemplateProject): boolean {
  if (project.slots.some(item => item.media !== null)) {
    return true;
  }

  const defaults = createProjectFromTemplate(project.template);

  for (let i = 0; i < project.slots.length; i += 1) {
    const current = project.slots[i].slot;
    const base = defaults.slots[i]?.slot;
    if (
      !base ||
      current.transition !== base.transition ||
      current.effect !== base.effect ||
      Math.abs(current.durationSec - base.durationSec) > 0.01
    ) {
      return true;
    }
  }

  if (project.textOverlays.length !== defaults.textOverlays.length) {
    return true;
  }

  for (let i = 0; i < project.textOverlays.length; i += 1) {
    const current = project.textOverlays[i];
    const base = defaults.textOverlays[i];
    if (
      !base ||
      current.id !== base.id ||
      current.text !== base.text ||
      current.style !== base.style ||
      current.color !== base.color ||
      current.fontSize !== base.fontSize ||
      current.alignment !== base.alignment ||
      current.position !== base.position ||
      Math.abs(current.x - base.x) > 0.002 ||
      Math.abs(current.y - base.y) > 0.002 ||
      current.visible !== base.visible ||
      current.zIndex !== base.zIndex ||
      current.backgroundColor !== base.backgroundColor ||
      Math.abs(current.startTimeSec - base.startTimeSec) > 0.01 ||
      Math.abs(current.endTimeSec - base.endTimeSec) > 0.01
    ) {
      return true;
    }
  }

  const curMusic = project.music;
  const defMusic = defaults.music;
  if (!curMusic && !defMusic) {
    return false;
  }
  if (!curMusic || !defMusic) {
    return true;
  }

  return (
    curMusic.id !== defMusic.id ||
    curMusic.sourceType !== defMusic.sourceType ||
    Math.abs(curMusic.volume - defMusic.volume) > 0.001 ||
    Boolean(curMusic.fadeIn) !== Boolean(defMusic.fadeIn) ||
    curMusic.fadeOut !== defMusic.fadeOut
  );
}
