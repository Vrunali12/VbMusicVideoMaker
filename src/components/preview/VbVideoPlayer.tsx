import React from 'react';
import {
  NativeSyntheticEvent,
  Platform,
  requireNativeComponent,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

export interface VideoLoadEvent {
  durationMs: number;
  width: number;
  height: number;
}

export interface VideoBufferingEvent {
  isBuffering: boolean;
}

export interface VideoErrorEvent {
  message: string;
}

interface NativeVbVideoPlayerProps {
  sourceUri: string;
  paused: boolean;
  volume: number;
  seekPositionMs: number;
  seekRequestId: number;
  style?: ViewStyle;
  onVideoLoad?: (event: NativeSyntheticEvent<VideoLoadEvent>) => void;
  onVideoBuffering?: (event: NativeSyntheticEvent<VideoBufferingEvent>) => void;
  onVideoError?: (event: NativeSyntheticEvent<VideoErrorEvent>) => void;
}

const NativeVbVideoPlayer =
  Platform.OS === 'android'
    ? requireNativeComponent<NativeVbVideoPlayerProps>('VbVideoPlayerView')
    : null;

interface VbVideoPlayerProps {
  sourceUri: string;
  paused: boolean;
  volume: number;
  seekPositionMs: number;
  seekRequestId: number;
  style?: ViewStyle;
  onLoad?: (info: VideoLoadEvent) => void;
  onBufferingChange?: (isBuffering: boolean) => void;
  onError?: (message: string) => void;
}

export function VbVideoPlayer({
  sourceUri,
  paused,
  volume,
  seekPositionMs,
  seekRequestId,
  style,
  onLoad,
  onBufferingChange,
  onError,
}: VbVideoPlayerProps) {
  if (!NativeVbVideoPlayer) {
    return <View style={[styles.fallback, style]} />;
  }

  return (
    <NativeVbVideoPlayer
      sourceUri={sourceUri}
      paused={paused}
      volume={volume}
      seekPositionMs={seekPositionMs}
      seekRequestId={seekRequestId}
      style={style}
      onVideoLoad={e => onLoad?.(e.nativeEvent)}
      onVideoBuffering={e => onBufferingChange?.(e.nativeEvent.isBuffering)}
      onVideoError={e => onError?.(e.nativeEvent.message)}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: '#000000',
  },
});
