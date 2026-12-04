import { SAMPLE_TEMPLATES } from '../src/data/templates';
import { isSupportedAudioFormat } from '../src/services/deviceAudioPicker';
import { createProjectFromTemplate } from '../src/utils/projectValidation';
import {
  buildTimelineSegments,
  computeEffectiveAudioVolume,
  formatPlaybackTime,
  getActiveSegmentAtTime,
  getActiveTextOverlaysAtTime,
} from '../src/utils/timelineEngine';

describe('Timeline Engine & Device Audio Validation', () => {
  it('builds cumulative segments and resolves active slot at any seek time', () => {
    const neon = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_neon_beat_reel')!;
    const project = createProjectFromTemplate(neon);
    const { segments, totalDurationSec } = buildTimelineSegments(project.slots);

    expect(segments).toHaveLength(6);
    expect(totalDurationSec).toBeCloseTo(10.7, 2);

    const startState = getActiveSegmentAtTime(segments, 0.4);
    expect(startState?.segmentIndex).toBe(0);
    expect(startState?.segment.slotState.slot.id).toBe('s1');

    const videoSlotState = getActiveSegmentAtTime(segments, 3.2);
    expect(videoSlotState?.segmentIndex).toBe(2);
    expect(videoSlotState?.segment.slotState.slot.acceptedType).toBe('video');
    expect(videoSlotState?.localTimeSec).toBeCloseTo(0.5, 2);
  });

  it('synchronizes timed text overlays and audio fade-out volume', () => {
    const neon = SAMPLE_TEMPLATES.find(t => t.id === 'tpl_neon_beat_reel')!;
    const project = createProjectFromTemplate(neon);

    const earlyOverlays = getActiveTextOverlaysAtTime(project.textOverlays, 1.0);
    expect(earlyOverlays.map(item => item.overlay.id)).toEqual(['txt_1']);

    const midGapOverlays = getActiveTextOverlaysAtTime(project.textOverlays, 4.2);
    expect(midGapOverlays).toHaveLength(0);

    const lateOverlays = getActiveTextOverlaysAtTime(project.textOverlays, 7.0);
    expect(lateOverlays.map(item => item.overlay.id)).toEqual(['txt_2']);

    expect(computeEffectiveAudioVolume(0.8, true, 5.0, 10.7)).toBe(0.8);
    expect(computeEffectiveAudioVolume(0.8, true, 9.95, 10.7)).toBeCloseTo(0.4, 1);
    expect(computeEffectiveAudioVolume(0.8, false, 10.5, 10.7)).toBe(0.8);
    expect(formatPlaybackTime(75)).toBe('1:15');
  });

  it('validates supported device audio formats', () => {
    expect(isSupportedAudioFormat('audio/mpeg', 'song.mp3')).toBe(true);
    expect(isSupportedAudioFormat('audio/mp4', 'track.m4a')).toBe(true);
    expect(isSupportedAudioFormat(null, 'beat.wav')).toBe(true);
    expect(isSupportedAudioFormat('application/pdf', 'doc.pdf')).toBe(false);
    expect(isSupportedAudioFormat('image/png', 'pic.png')).toBe(false);
  });
});
