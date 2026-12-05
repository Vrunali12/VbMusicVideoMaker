import {
  createDefaultMusicForTemplate,
  filterSampleMusicTracks,
  MUSIC_CATEGORIES,
  SAMPLE_MUSIC_TRACKS,
  toMusicTrack,
} from '../src/data/sampleMusic';
import { SAMPLE_TEMPLATES } from '../src/data/templates';
import { buildExportConfig } from '../src/services/videoExporter';
import { createProjectFromTemplate } from '../src/utils/projectValidation';
import { computeEffectiveAudioVolume } from '../src/utils/timelineEngine';

describe('Music Library Categories, Filtering, Fade Envelopes & Export Sync', () => {
  it('provides all 5 music categories and 3 built-in tracks per category (12 total)', () => {
    expect(MUSIC_CATEGORIES).toEqual([
      'All',
      'Romantic',
      'Birthday',
      'Trending',
      'Cinematic',
    ]);
    expect(SAMPLE_MUSIC_TRACKS).toHaveLength(12);
    expect(new Set(SAMPLE_MUSIC_TRACKS.map(t => t.id)).size).toBe(12);

    expect(filterSampleMusicTracks('Romantic')).toHaveLength(3);
    expect(filterSampleMusicTracks('Birthday')).toHaveLength(3);
    expect(filterSampleMusicTracks('Trending')).toHaveLength(3);
    expect(filterSampleMusicTracks('Cinematic')).toHaveLength(3);
  });

  it('filters built-in music tracks accurately by category and search query', () => {
    expect(filterSampleMusicTracks('Romantic', 'moonlight')).toHaveLength(1);
    expect(filterSampleMusicTracks('Romantic', 'moonlight')[0].id).toBe(
      'mus_moonlight_piano',
    );
    expect(filterSampleMusicTracks('All', 'piano').length).toBeGreaterThanOrEqual(
      2,
    );
    expect(filterSampleMusicTracks('Birthday', 'no-such-track')).toHaveLength(0);
  });

  it('preserves default music mappings across all 8 sample templates', () => {
    for (const tpl of SAMPLE_TEMPLATES) {
      const music = createDefaultMusicForTemplate(tpl);
      expect(music.id).toBe(tpl.defaultMusic.id);
      expect(music.sourceType).toBe('sample');
      expect(music.rawResourceName).toBeTruthy();
      expect(music.category).toBeDefined();
    }
  });

  it('computes accurate fade-in and fade-out audio volume envelopes', () => {
    // No fade-in at t = 0
    expect(computeEffectiveAudioVolume(0.8, true, 0, 10, false)).toBe(0.8);
    // Fade-in ramps smoothly 0 -> base over 1.0s
    expect(computeEffectiveAudioVolume(0.8, true, 0, 10, true)).toBe(0);
    expect(computeEffectiveAudioVolume(0.8, true, 0.5, 10, true)).toBeCloseTo(
      0.4,
      2,
    );
    expect(computeEffectiveAudioVolume(0.8, true, 2.0, 10, true)).toBeCloseTo(
      0.8,
      2,
    );
    // Fade-out ramps smoothly over trailing 1.5s
    expect(computeEffectiveAudioVolume(0.8, true, 9.25, 10, true)).toBeCloseTo(
      0.4,
      2,
    );
    expect(computeEffectiveAudioVolume(0.8, true, 10, 10, true)).toBe(0);
  });

  it('forwards fadeIn, fadeOut, volume, and custom device URIs in MP4 export config', () => {
    const template = SAMPLE_TEMPLATES[0];
    const project = createProjectFromTemplate(template);
    const filledSlots = project.slots.map((item, idx) => ({
      ...item,
      media: {
        id: `m_${idx}`,
        uri: `file:///tmp/item_${idx}.${item.slot.acceptedType === 'video' ? 'mp4' : 'jpg'}`,
        fileName: `item_${idx}`,
        kind: (item.slot.acceptedType === 'video' ? 'video' : 'photo') as
          | 'video'
          | 'photo',
      },
    }));

    const sampleTrack = SAMPLE_MUSIC_TRACKS.find(
      t => t.id === 'mus_moonlight_piano',
    )!;
    const sampleExport = buildExportConfig(
      {
        ...project,
        slots: filledSlots,
        music: toMusicTrack(sampleTrack, 0.65, true, true),
      },
      '720p',
    );
    expect(sampleExport.music).toEqual({
      rawResourceName: 'mus_moonlight_piano',
      customUri: undefined,
      volume: 0.65,
      fadeIn: true,
      fadeOut: true,
    });

    const customExport = buildExportConfig(
      {
        ...project,
        slots: filledSlots,
        music: {
          id: 'device_123',
          title: 'My Custom Song',
          artist: 'my_song.mp3',
          uri: 'file:///cache/my_song.mp3',
          sourceType: 'device',
          durationSec: 42,
          startOffsetSec: 0,
          volume: 0.75,
          fadeIn: true,
          fadeOut: false,
        },
      },
      '1080p',
    );
    expect(customExport.music).toEqual({
      rawResourceName: undefined,
      customUri: 'file:///cache/my_song.mp3',
      volume: 0.75,
      fadeIn: true,
      fadeOut: false,
    });
  });
});
