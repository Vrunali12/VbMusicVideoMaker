import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS } from '../theme/colors';
import { PhotoItem } from '../types/project';

interface PhotoStripProps {
  photos: PhotoItem[];
  selectedPhotoId: string | null;
  onSelectPhoto: (id: string) => void;
  onRemovePhoto: (id: string) => void;
  onAddPhotos: () => void;
}

export function PhotoStrip({
  photos,
  selectedPhotoId,
  onSelectPhoto,
  onRemovePhoto,
  onAddPhotos,
}: PhotoStripProps) {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionLabel}>PHOTO TIMELINE</Text>
        <Text style={styles.hintText}>
          {photos.length > 0 ? 'Tap a photo to inspect' : 'Empty timeline'}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {photos.map((photo, index) => {
          const isSelected = photo.id === selectedPhotoId;
          return (
            <View key={photo.id} style={styles.thumbWrapper}>
              <Pressable
                onPress={() => onSelectPhoto(photo.id)}
                style={[
                  styles.thumbButton,
                  isSelected && styles.thumbButtonActive,
                ]}>
                <Image
                  source={{ uri: photo.uri }}
                  style={styles.thumbImage}
                  resizeMode="cover"
                />
                <View style={styles.indexBadge}>
                  <Text style={styles.indexText}>{index + 1}</Text>
                </View>
              </Pressable>
              <Pressable
                onPress={() => onRemovePhoto(photo.id)}
                hitSlop={6}
                style={styles.removeBadge}>
                <Text style={styles.removeBadgeText}>×</Text>
              </Pressable>
            </View>
          );
        })}

        <Pressable
          onPress={onAddPhotos}
          style={({ pressed }) => [
            styles.addTile,
            pressed && styles.addTilePressed,
          ]}>
          <Text style={styles.addTilePlus}>+</Text>
          <Text style={styles.addTileLabel}>Add</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  hintText: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 10,
    alignItems: 'center',
  },
  thumbWrapper: {
    position: 'relative',
    paddingTop: 4,
    paddingRight: 4,
  },
  thumbButton: {
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceElevated,
  },
  thumbButtonActive: {
    borderColor: COLORS.accent,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  indexBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: 'rgba(11, 13, 18, 0.8)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  indexText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },
  removeBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeBadgeText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 15,
  },
  addTile: {
    width: 64,
    height: 64,
    marginTop: 4,
    borderRadius: 10,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.borderActive,
    backgroundColor: COLORS.accentSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addTilePressed: {
    opacity: 0.75,
  },
  addTilePlus: {
    color: COLORS.accent,
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 24,
  },
  addTileLabel: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '700',
  },
});
