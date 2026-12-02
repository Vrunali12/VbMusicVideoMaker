import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { AspectRatio, PhotoItem } from '../types/project';

interface PreviewStageProps {
  selectedPhoto: PhotoItem | null;
  selectedIndex: number;
  totalPhotos: number;
  aspectRatio: AspectRatio;
  onAddPhotos: () => void;
}

const ASPECT_RATIO_VALUES: Record<AspectRatio, number> = {
  '9:16': 9 / 16,
  '16:9': 16 / 9,
  '1:1': 1,
};

export function PreviewStage({
  selectedPhoto,
  selectedIndex,
  totalPhotos,
  aspectRatio,
  onAddPhotos,
}: PreviewStageProps) {
  return (
    <View style={styles.stageWrapper}>
      {selectedPhoto ? (
        <View
          style={[
            styles.canvasFrame,
            { aspectRatio: ASPECT_RATIO_VALUES[aspectRatio] },
          ]}>
          <Image
            source={{ uri: selectedPhoto.uri }}
            style={styles.previewImage}
            resizeMode="cover"
          />
          <View style={styles.overlayBadge}>
            <Text style={styles.overlayBadgeText}>
              Slide {selectedIndex + 1}/{totalPhotos} · {selectedPhoto.durationSec}s
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <Text style={styles.emptyIconText}>+</Text>
          </View>
          <Text style={styles.emptyTitle}>Create Your Music Video</Text>
          <Text style={styles.emptyDescription}>
            Select multiple photos from your phone gallery to start building
            your video timeline.
          </Text>
          <Pressable
            onPress={onAddPhotos}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
            ]}>
            <Text style={styles.primaryButtonText}>Select Photos from Gallery</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stageWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: COLORS.background,
  },
  canvasFrame: {
    maxHeight: '100%',
    maxWidth: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.black,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  overlayBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(11, 13, 18, 0.78)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  overlayBadgeText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  emptyIconText: {
    color: COLORS.accent,
    fontSize: 28,
    fontWeight: '600',
    lineHeight: 30,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyDescription: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 18,
  },
  primaryButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
