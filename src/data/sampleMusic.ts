import { MusicCategory, MusicTrack } from '../types/project';
import { VideoTemplate } from '../types/template';

export type SampleMusicCategory = Exclude<MusicCategory, 'All'>;

export const MUSIC_CATEGORIES: ReadonlyArray<MusicCategory> = [
  'All',
  'Romantic',
  'Birthday',
  'Trending',
  'Cinematic',
];

export interface SampleMusicTrack {
  id: string;
  title: string;
  artist: string;
  mood: string;
  category: SampleMusicCategory;
  bpm: number;
  durationSec: number;
  rawResourceName: string;
}

export const SAMPLE_MUSIC_TRACKS: ReadonlyArray<SampleMusicTrack> = [
  // Trending
  {
    id: 'mus_neon_pulse',
    title: 'Neon Pulse 128',
    artist: 'VB Studio Beats',
    mood: 'Energetic Synth',
    category: 'Trending',
    bpm: 128,
    durationSec: 14,
    rawResourceName: 'mus_neon_pulse',
  },
  {
    id: 'mus_squad_bounce',
    title: 'Weekend Bounce',
    artist: 'VB Street',
    mood: 'Upbeat Indie',
    category: 'Trending',
    bpm: 114,
    durationSec: 14,
    rawResourceName: 'mus_squad_bounce',
  },
  {
    id: 'mus_viral_snap',
    title: 'Reels Drop 124',
    artist: 'VB Studio Beats',
    mood: 'Modern Viral Groove',
    category: 'Trending',
    bpm: 124,
    durationSec: 15,
    rawResourceName: 'mus_viral_snap',
  },

  // Romantic
  {
    id: 'mus_velvet_strings',
    title: 'Velvet Dusk',
    artist: 'VB Acoustic',
    mood: 'Romantic Piano',
    category: 'Romantic',
    bpm: 84,
    durationSec: 15,
    rawResourceName: 'mus_velvet_strings',
  },
  {
    id: 'mus_analog_waltz',
    title: 'Golden Love Waltz',
    artist: 'VB Tape Room',
    mood: 'Warm Lo-Fi Romance',
    category: 'Romantic',
    bpm: 78,
    durationSec: 16,
    rawResourceName: 'mus_analog_waltz',
  },
  {
    id: 'mus_moonlight_piano',
    title: 'Moonlight Serenade',
    artist: 'VB Acoustic',
    mood: 'Soft Piano Melody',
    category: 'Romantic',
    bpm: 76,
    durationSec: 16,
    rawResourceName: 'mus_moonlight_piano',
  },

  // Birthday
  {
    id: 'mus_confetti_pop',
    title: 'Confetti Groove',
    artist: 'VB Party Collective',
    mood: 'Upbeat Party Pop',
    category: 'Birthday',
    bpm: 118,
    durationSec: 14,
    rawResourceName: 'mus_confetti_pop',
  },
  {
    id: 'mus_prism_dhol',
    title: 'Prism Celebration',
    artist: 'VB Festive',
    mood: 'Rhythmic Celebration',
    category: 'Birthday',
    bpm: 122,
    durationSec: 14,
    rawResourceName: 'mus_prism_dhol',
  },
  {
    id: 'mus_happy_chimes',
    title: 'Birthday Sparkle',
    artist: 'VB Party Collective',
    mood: 'Cheerful Chimes',
    category: 'Birthday',
    bpm: 120,
    durationSec: 15,
    rawResourceName: 'mus_happy_chimes',
  },

  // Cinematic
  {
    id: 'mus_epic_horizon',
    title: 'Horizon Score',
    artist: 'VB Cinema Lab',
    mood: 'Orchestral Ambient',
    category: 'Cinematic',
    bpm: 92,
    durationSec: 16,
    rawResourceName: 'mus_epic_horizon',
  },
  {
    id: 'mus_coastal_breeze',
    title: 'Coastal Breeze',
    artist: 'VB Horizon',
    mood: 'Warm Atmospheric',
    category: 'Cinematic',
    bpm: 108,
    durationSec: 15,
    rawResourceName: 'mus_coastal_breeze',
  },
  {
    id: 'mus_cinema_dawn',
    title: 'Dawn Overture',
    artist: 'VB Cinema Lab',
    mood: 'Dramatic Strings',
    category: 'Cinematic',
    bpm: 86,
    durationSec: 16,
    rawResourceName: 'mus_cinema_dawn',
  },
];

export function filterSampleMusicTracks(
  category: MusicCategory,
  searchQuery: string = '',
  tracks: ReadonlyArray<SampleMusicTrack> = SAMPLE_MUSIC_TRACKS,
): SampleMusicTrack[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return tracks.filter(track => {
    const matchesCategory =
      category === 'All' || track.category === category;
    if (!matchesCategory) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      track.title.toLowerCase().includes(normalizedQuery) ||
      track.mood.toLowerCase().includes(normalizedQuery) ||
      track.artist.toLowerCase().includes(normalizedQuery) ||
      track.category.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function findSampleMusicById(
  id: string,
): SampleMusicTrack | undefined {
  return SAMPLE_MUSIC_TRACKS.find(track => track.id === id);
}

export function toMusicTrack(
  sample: SampleMusicTrack,
  volume: number = 0.85,
  fadeOut: boolean = true,
  fadeIn: boolean = false,
): MusicTrack {
  return {
    id: sample.id,
    title: sample.title,
    artist: sample.artist,
    mood: sample.mood,
    category: sample.category,
    bpm: sample.bpm,
    uri: `android.resource://com.vbmusicvideomaker/raw/${sample.rawResourceName}`,
    rawResourceName: sample.rawResourceName,
    sourceType: 'sample',
    durationSec: sample.durationSec,
    startOffsetSec: 0,
    volume,
    fadeIn,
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
    false,
  );
}
