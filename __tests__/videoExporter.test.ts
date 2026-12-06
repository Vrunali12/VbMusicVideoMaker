import { SAMPLE_TEMPLATES } from '../src/data/templates';
import {
  buildExportConfig,
  formatFileSize,
  getExportDimensions,
} from '../src/services/videoExporter';
import { createProjectFromTemplate } from '../src/utils/projectValidation';

describe('Video Exporter Config & Dimensions', () => {
  it('computes exact even dimensions for 720p and 1080p across aspect ratios', () => {
    expect(getExportDimensions('9:16', '720p')).toEqual({
      width: 720,
      height: 1280,
    });
    expect(getExportDimensions('9:16', '1080p')).toEqual({
      width: 1080,
      height: 1920,
    });
    expect(getExportDimensions('16:9', '720p')).toEqual({
      width: 1280,
      height: 720,
    });
    expect(getExportDimensions('16:9', '1080p')).toEqual({
      width: 1920,
      height: 1080,
    });
    expect(getExportDimensions('1:1', '720p')).toEqual({
      width: 720,
      height: 720,
    });
    expect(getExportDimensions('1:1', '1080p')).toEqual({
      width: 1080,
      height: 1080,
    });
  });

  it('throws when building export config with unfilled required slots', () => {
    const template = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_romantic_story')!;
    const project = createProjectFromTemplate(template);

    expect(() => buildExportConfig(project, '720p')).toThrow(
      /before exporting MP4/i,
    );
  });

  it('builds complete native Media3 export payload with music, transitions, effects, and text', () => {
    const neon = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_neon_beat_reel')!;
    const baseProject = createProjectFromTemplate(neon);

    const filledSlots = baseProject.slots.map((item, idx) => ({
      ...item,
      media: {
        id: `asset_${idx}`,
        uri:
          item.slot.acceptedType === 'video'
            ? `file:///storage/clip_${idx}.mp4`
            : `file:///storage/photo_${idx}.jpg`,
        fileName: `media_${idx}`,
        kind: (item.slot.acceptedType === 'video' ? 'video' : 'photo') as
          | 'video'
          | 'photo',
      },
    }));

    const project = {
      ...baseProject,
      slots: filledSlots,
      textOverlays: baseProject.textOverlays.map((ov, i) =>
        i === 0 ? { ...ov, text: '  ' } : { ...ov, visible: i === 1 },
      ),
    };

    const config = buildExportConfig(project, '1080p');
    expect(config.width).toBe(1080);
    expect(config.height).toBe(1920);
    expect(config.slots).toHaveLength(6);
    expect(config.slots[2].mediaKind).toBe('video');
    expect(config.slots[2].transition).toBe(filledSlots[2].slot.transition);
    expect(config.music?.rawResourceName).toBeDefined();
    expect(config.music?.fadeOut).toBe(true);
    // Blank and hidden overlays filtered out
    expect(config.textOverlays.every(ov => ov.text.trim().length > 0)).toBe(
      true,
    );

    const withHidden = buildExportConfig(
      {
        ...baseProject,
        slots: filledSlots,
        textOverlays: baseProject.textOverlays.map(ov => ({
          ...ov,
          visible: false,
        })),
      },
      '720p',
    );
    expect(withHidden.textOverlays).toHaveLength(0);
  });

  it('formats byte sizes consistently', () => {
    expect(formatFileSize(0)).toBe('0 MB');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.00 MB');
    expect(formatFileSize(14.5 * 1024 * 1024)).toBe('14.5 MB');
  });
});
