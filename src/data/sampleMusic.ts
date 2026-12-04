import { MusicTrack } from '../types/project';
import { VideoTemplate } from '../types/template';

export interface SampleMusicTrack {
  id: string;
  title: string;
  artist: string;
  mood: string;
  bpm: number;
  durationSec: number;
  rawResourceName: string;
}

export const SAMPLE_MUSIC_TRACKS: ReadonlyArray<SampleMusicTrack> = [
  {
    id: 'mus_neon_pulse',
    title: 'Neon Pulse 128',
    artist: 'VB Studio Beats',
    mood: 'Energetic Synth',
    bpm: 128,
    durationSec: 14,
    rawResourceName: 'mus_neon_pulse',
  },
  {
    id: 'mus_velvet_strings',
    title: 'Velvet Dusk',
    artist: 'VB Acoustic',
    mood: 'Romantic Piano',
    bpm: 84,
    durationSec: 15,
    rawResourceName: 'mus_velvet_strings',
  },
  {
    id: 'mus_confetti_pop',
    title: 'Confetti Groove',
    artist: 'VB Party Collective',
    mood: 'Upbeat Pop',
    bpm: 118,
    durationSec: 14,
    rawResourceName: 'mus_confetti_pop',
  },
  {
    id: 'mus_epic_horizon',
    title: 'Horizon Score',
    artist: 'VB Cinema Lab',
    mood: 'Orchestral Ambient',
    bpm: 92,
    durationSec: 16,
    rawResourceName: 'mus_epic_horizon',
  },
  {
    id: 'mus_coastal_breeze',
    title: 'Coastal Breeze',
    artist: 'VB Horizon',
    mood: 'Tropical Chill',
    bpm: 108,
    durationSec: 15,
    rawResourceName: 'mus_coastal_breeze',
  },
  {
    id: 'mus_prism_dhol',
    title: 'Prism Celebration',
    artist: 'VB Festive',
    mood: 'Rhythmic Festive',
    bpm: 122,
    durationSec: 14,
    rawResourceName: 'mus_prism_dhol',
  },
  {
    id: 'mus_squad_bounce',
    title: 'Weekend Bounce',
    artist: 'VB Street',
    mood: 'Upbeat Indie',
    bpm: 114,
    durationSec: 14,
    rawResourceName: 'mus_squad_bounce',
  },
  {
    id: 'mus_analog_waltz',
    title: 'Analog Waltz',
    artist: 'VB Tape Room',
    mood: 'Nostalgic Lo-Fi',
    bpm: 78,
    durationSec: 16,
    rawResourceName: 'mus_analog_waltz',
  },
];

export function findSampleMusicById(
  id: string,
): SampleMusicTrack | undefined {
  return SAMPLE_MUSIC_TRACKS.find(track => track.id === id);
}

export function toMusicTrack(
  sample: SampleMusicTrack,
  volume: number = 0.85,
  fadeOut: boolean = true,
): MusicTrack {
  return {
    id: sample.id,
    title: sample.title,
    artist: sample.artist,
    mood: sample.mood,
    bpm: sample.bpm,
    uri: `android.resource://com.vbmusicvideomaker/raw/${sample.rawResourceName}`,
    rawResourceName: sample.rawResourceName,
    sourceType: 'sample',
    durationSec: sample.durationSec,
    startOffsetSec: 0,
    volume,
    fadeOut,
  };
}

export function createDefaultMusicForTemplate(
  template: VideoTemplate,
): MusicTrack {
  const sample =
    findSampleMusicById(template.defaultMusic.id) ?? SAMPLE_MUSIC_TRACKS[0];

  return toMusicTrack(
    sample,
    template.defaultMusic.defaultVolume,
    template.defaultMusic.fadeOut,
  );
}
