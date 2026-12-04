import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import { MusicTrack } from '../types/project';

export interface AudioPreviewPlaybackInfo {
  started: boolean;
  trackName: string;
  resId: number;
  durationMs: number;
  isPlaying: boolean;
  playerVolume: number;
  streamVolume: number;
  maxStreamVolume: number;
  routedDeviceType: number;
  routedDeviceLabel: string;
  isRemoteSubmix: boolean;
}

export interface DeviceAudioMetadata {
  durationSec: number;
  durationMs: number;
  title?: string;
  artist?: string;
  mimeType?: string;
}

interface VbAudioNativeModule {
  playSampleTrack(
    rawName: string,
    volume: number,
    loop: boolean,
  ): Promise<AudioPreviewPlaybackInfo>;
  playAudioUri(
    uriString: string,
    volume: number,
    loop: boolean,
    startPositionMs: number,
  ): Promise<AudioPreviewPlaybackInfo>;
  pause(): Promise<boolean>;
  resume(): Promise<boolean>;
  seekTo(positionMs: number): Promise<boolean>;
  setVolume(volume: number): Promise<boolean>;
  stop(): Promise<boolean>;
  getAudioMetadata(uriString: string): Promise<DeviceAudioMetadata>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

function getVbAudioModule(): VbAudioNativeModule | null {
  if (Platform.OS !== 'android') {
    return null;
  }
  const mod = NativeModules.VbAudioModule as VbAudioNativeModule | undefined;
  return mod ?? null;
}

function requireVbAudioModule(): VbAudioNativeModule {
  if (Platform.OS !== 'android') {
    throw new Error('Native audio playback is only supported on Android.');
  }
  const mod = getVbAudioModule();
  if (!mod) {
    throw new Error(
      'VbAudioModule native bridge is not loaded in this APK. Please rebuild and reinstall the Android app.',
    );
  }
  return mod;
}

let cachedEmitter: NativeEventEmitter | null = null;

function getEmitter(): NativeEventEmitter | null {
  const mod = getVbAudioModule();
  if (!mod) {
    return null;
  }
  if (!cachedEmitter) {
    cachedEmitter = new NativeEventEmitter(mod);
  }
  return cachedEmitter;
}

export async function playSampleAudio(
  rawResourceName: string,
  volume: number = 0.85,
  loop: boolean = true,
): Promise<AudioPreviewPlaybackInfo> {
  const mod = requireVbAudioModule();
  return mod.playSampleTrack(rawResourceName, volume, loop);
}

export async function playAudioTrack(
  track: MusicTrack,
  startPositionMs: number = 0,
  volumeOverride?: number,
): Promise<AudioPreviewPlaybackInfo> {
  const mod = requireVbAudioModule();
  const volume = volumeOverride ?? track.volume;

  if (track.sourceType === 'sample' && track.rawResourceName) {
    const info = await mod.playSampleTrack(track.rawResourceName, volume, true);
    if (startPositionMs > 0) {
      await mod.seekTo(Math.round(startPositionMs));
    }
    return info;
  }

  return mod.playAudioUri(
    track.uri,
    volume,
    true,
    Math.max(0, Math.round(startPositionMs)),
  );
}

export async function pauseAudioPreview(): Promise<void> {
  const mod = getVbAudioModule();
  if (!mod) {
    return;
  }
  await mod.pause();
}

export async function resumeAudioPreview(): Promise<boolean> {
  const mod = getVbAudioModule();
  if (!mod) {
    return false;
  }
  return mod.resume();
}

export async function seekAudioPreview(positionMs: number): Promise<void> {
  const mod = getVbAudioModule();
  if (!mod) {
    return;
  }
  await mod.seekTo(Math.max(0, Math.round(positionMs)));
}

export async function setAudioPreviewVolume(volume: number): Promise<void> {
  const mod = getVbAudioModule();
  if (!mod) {
    return;
  }
  await mod.setVolume(volume);
}

export async function stopAudioPreview(): Promise<void> {
  const mod = getVbAudioModule();
  if (!mod) {
    return;
  }
  await mod.stop();
}

export async function getDeviceAudioMetadata(
  uri: string,
): Promise<DeviceAudioMetadata> {
  const mod = requireVbAudioModule();
  return mod.getAudioMetadata(uri);
}

export function subscribeAudioPreviewEnded(callback: () => void): () => void {
  const emitter = getEmitter();
  if (!emitter) {
    return () => {};
  }
  const sub = emitter.addListener('VbAudioTrackEnded', callback);
  return () => sub.remove();
}
