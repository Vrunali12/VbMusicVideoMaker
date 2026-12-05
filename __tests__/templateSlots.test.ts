import { SAMPLE_TEMPLATES } from '../src/data/templates';
import { validatePickedAsset } from '../src/services/mediaPicker';
import {
  createProjectFromTemplate,
  hasUnsavedEditorChanges,
  validateTemplateSlots,
} from '../src/utils/projectValidation';

describe('Template slots & media validation', () => {
  it('preserves distinct slot requirements across templates', () => {
    const velvet = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_romantic_story');
    const neon = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_neon_beat_reel');
    const cinema = SAMPLE_TEMPLATES.find(
      t => t.id === 'tpl_cinematic_horizon',
    );

    expect(velvet).toBeDefined();
    expect(neon).toBeDefined();
    expect(cinema).toBeDefined();

    const velvetProject = createProjectFromTemplate(velvet!);
    expect(velvetProject.slots).toHaveLength(5);
    expect(
      velvetProject.slots.every(s => s.slot.acceptedType === 'photo'),
    ).toBe(true);

    const neonProject = createProjectFromTemplate(neon!);
    expect(neonProject.slots).toHaveLength(6);
    expect(
      neonProject.slots.filter(s => s.slot.acceptedType === 'photo'),
    ).toHaveLength(4);
    expect(
      neonProject.slots.filter(s => s.slot.acceptedType === 'video'),
    ).toHaveLength(2);

    const cinemaProject = createProjectFromTemplate(cinema!);
    expect(cinemaProject.template.aspectRatio).toBe('16:9');
    expect(
      cinemaProject.slots.filter(s => s.slot.acceptedType === 'video'),
    ).toHaveLength(2);
  });

  it('tracks missing photo and video slots accurately', () => {
    const neon = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_neon_beat_reel')!;
    const project = createProjectFromTemplate(neon);

    const initial = validateTemplateSlots(project.slots);
    expect(initial.isComplete).toBe(false);
    expect(initial.filledCount).toBe(0);
    expect(initial.emptyPhotoSlotIds).toHaveLength(4);
    expect(initial.emptyVideoSlotIds).toHaveLength(2);

    const filledSlots = project.slots.map(item => ({
      ...item,
      media: {
        id: `m_${item.slot.id}`,
        uri:
          item.slot.acceptedType === 'video'
            ? 'file:///clip.mp4'
            : 'file:///photo.jpg',
        fileName:
          item.slot.acceptedType === 'video' ? 'clip.mp4' : 'photo.jpg',
        kind: item.slot.acceptedType === 'video' ? ('video' as const) : ('photo' as const),
      },
    }));

    const complete = validateTemplateSlots(filledSlots);
    expect(complete.isComplete).toBe(true);
    expect(complete.missingCount).toBe(0);
    expect(complete.missingSummary).toBeNull();
  });

  it('validates picked photo and video assets against slot type', () => {
    const validPhoto = validatePickedAsset(
      { uri: 'content://media/1.jpg', type: 'image/jpeg', fileName: '1.jpg' },
      'photo',
    );
    expect(validPhoto.asset?.kind).toBe('photo');

    const validVideo = validatePickedAsset(
      {
        uri: 'content://media/2.mp4',
        type: 'video/mp4',
        fileName: '2.mp4',
        duration: 4,
      },
      'video',
    );
    expect(validVideo.asset?.kind).toBe('video');

    const photoInVideoSlot = validatePickedAsset(
      { uri: 'content://media/1.jpg', type: 'image/jpeg', fileName: '1.jpg' },
      'video',
    );
    expect(photoInVideoSlot.asset).toBeNull();

    const videoInPhotoSlot = validatePickedAsset(
      {
        uri: 'content://media/2.mp4',
        type: 'video/mp4',
        fileName: '2.mp4',
        duration: 4,
      },
      'photo',
    );
    expect(videoInPhotoSlot.asset).toBeNull();

    const gifRejected = validatePickedAsset(
      { uri: 'content://media/anim.gif', type: 'image/gif', fileName: 'anim.gif' },
      'photo',
    );
    expect(gifRejected.asset).toBeNull();
  });

  it('initializes template-specific music, transitions, effects, and text overlays', () => {
    const neon = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_neon_beat_reel')!;
    const velvet = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_romantic_story')!;

    const neonProject = createProjectFromTemplate(neon);
    const velvetProject = createProjectFromTemplate(velvet);

    expect(neonProject.music?.id).toBe('mus_neon_pulse');
    expect(neonProject.music?.bpm).toBe(128);
    expect(neonProject.music?.volume).toBe(0.9);
    expect(neonProject.textOverlays[0].text).toBe('FEEL THE BEAT');
    expect(neonProject.textOverlays[0].style).toBe('neonGlow');
    expect(neonProject.slots[0].slot.transition).toBe('flash');

    expect(velvetProject.music?.id).toBe('mus_velvet_strings');
    expect(velvetProject.music?.bpm).toBe(84);
    expect(velvetProject.textOverlays[0].text).toBe('Every Moment With You');
    expect(velvetProject.textOverlays[0].style).toBe('cinematicSerif');
    expect(velvetProject.slots[0].slot.effect).toBe('warm');
  });

  it('detects unsaved media, text, transition, effect, and music changes safely', () => {
    const velvet = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_romantic_story')!;
    const baseProject = createProjectFromTemplate(velvet);
    expect(hasUnsavedEditorChanges(baseProject)).toBe(false);

    const withMedia = {
      ...baseProject,
      slots: baseProject.slots.map((item, idx) =>
        idx === 0
          ? {
              ...item,
              media: {
                id: 'm1',
                uri: 'file:///photo.jpg',
                fileName: 'photo.jpg',
                kind: 'photo' as const,
              },
            }
          : item,
      ),
    };
    expect(hasUnsavedEditorChanges(withMedia)).toBe(true);

    const withTransition = {
      ...baseProject,
      slots: baseProject.slots.map((item, idx) =>
        idx === 0
          ? { ...item, slot: { ...item.slot, transition: 'zoomIn' as const } }
          : item,
      ),
    };
    expect(hasUnsavedEditorChanges(withTransition)).toBe(true);

    const withEditedText = {
      ...baseProject,
      textOverlays: baseProject.textOverlays.map((ov, idx) =>
        idx === 0 ? { ...ov, text: 'Happy Anniversary' } : ov,
      ),
    };
    expect(hasUnsavedEditorChanges(withEditedText)).toBe(true);

    const withRemovedMusic = { ...baseProject, music: null };
    expect(hasUnsavedEditorChanges(withRemovedMusic)).toBe(true);
  });
});
