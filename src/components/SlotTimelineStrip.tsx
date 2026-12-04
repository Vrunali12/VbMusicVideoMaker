import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS } from '../theme/colors';
import { TemplateSlotState } from '../types/project';
import { SlotValidationSummary } from '../utils/projectValidation';

interface SlotTimelineStripProps {
  slots: ReadonlyArray<TemplateSlotState>;
  selectedSlotId: string;
  validation: SlotValidationSummary;
  onSelectSlot: (slotId: string) => void;
  onPickSlotMedia: (slotId: string) => void;
  onClearSlotMedia: (slotId: string) => void;
}

interface SlotThumbnailTileProps {
  item: TemplateSlotState;
  isSelected: boolean;
  onSelect: () => void;
  onPick: () => void;
  onClear: () => void;
}

function SlotThumbnailTile({
  item,
  isSelected,
  onSelect,
  onPick,
  onClear,
}: SlotThumbnailTileProps) {
  const { slot, media } = item;
  const [thumbError, setThumbError] = useState(false);

  const slotTypeTag =
    slot.acceptedType === 'video'
      ? 'VID'
      : slot.acceptedType === 'photo'
        ? 'IMG'
        : 'CLIP';

  if (!media) {
    return (
      <View style={styles.thumbWrapper}>
        <Pressable
          onPress={() => {
            onSelect();
            onPick();
          }}
          style={({ pressed }) => [
            styles.emptySlotTile,
            isSelected && styles.emptySlotTileActive,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.emptySlotIndex}>#{slot.index}</Text>
          <Text style={styles.emptySlotPlus}>+</Text>
          <Text style={styles.emptySlotType}>{slotTypeTag}</Text>
          <Text style={styles.emptySlotDuration}>{slot.durationSec}s</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.thumbWrapper}>
      <Pressable
        onPress={onSelect}
        style={[
          styles.filledSlotTile,
          isSelected && styles.filledSlotTileActive,
        ]}>
        {thumbError ? (
          <View style={styles.videoFallbackThumb}>
            <Text style={styles.videoFallbackThumbIcon}>🎬</Text>
            <Text style={styles.videoFallbackThumbLabel}>{slotTypeTag}</Text>
          </View>
        ) : (
          <Image
            source={{ uri: media.uri }}
            style={styles.thumbImage}
            resizeMode="cover"
            onError={() => setThumbError(true)}
          />
        )}

        <View style={styles.typePill}>
          <Text style={styles.typePillText}>
            {media.kind === 'video' ? 'VID' : 'IMG'}
          </Text>
        </View>

        <View style={styles.indexBadge}>
          <Text style={styles.indexText}>
            #{slot.index} · {slot.durationSec}s
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={onClear}
        hitSlop={6}
        style={styles.removeBadge}>
        <Text style={styles.removeBadgeText}>×</Text>
      </Pressable>
    </View>
  );
}

export function SlotTimelineStrip({
  slots,
  selectedSlotId,
  validation,
  onSelectSlot,
  onPickSlotMedia,
  onClearSlotMedia,
}: SlotTimelineStripProps) {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionLabel}>
          TEMPLATE SLOTS ({validation.filledCount}/{validation.totalSlots})
        </Text>
        <Text
          style={[
            styles.validationHint,
            validation.isComplete
              ? styles.validationReady
              : styles.validationMissing,
          ]}
          numberOfLines={1}>
          {validation.missingSummary ?? 'All slots ready ✓'}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        {slots.map(item => (
          <SlotThumbnailTile
            key={`${item.slot.id}_${item.media?.uri ?? 'empty'}`}
            item={item}
            isSelected={item.slot.id === selectedSlotId}
            onSelect={() => onSelectSlot(item.slot.id)}
            onPick={() => onPickSlotMedia(item.slot.id)}
            onClear={() => onClearSlotMedia(item.slot.id)}
          />
        ))}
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
    gap: 10,
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  validationHint: {
    flex: 1,
    textAlign: 'right',
    fontSize: 11,
    fontWeight: '600',
  },
  validationMissing: {
    color: COLORS.warning,
  },
  validationReady: {
    color: COLORS.success,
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
  emptySlotTile: {
    width: 72,
    height: 76,
    borderRadius: 11,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.warning,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  emptySlotTileActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentSoft,
  },
  emptySlotIndex: {
    position: 'absolute',
    top: 4,
    left: 6,
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '800',
  },
  emptySlotPlus: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 20,
    marginTop: 6,
  },
  emptySlotType: {
    color: COLORS.warning,
    fontSize: 10,
    fontWeight: '800',
  },
  emptySlotDuration: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '600',
  },
  filledSlotTile: {
    width: 72,
    height: 76,
    borderRadius: 11,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceElevated,
  },
  filledSlotTileActive: {
    borderColor: COLORS.accent,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  videoFallbackThumb: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
  },
  videoFallbackThumbIcon: {
    fontSize: 18,
  },
  videoFallbackThumbLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  typePill: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: 'rgba(11, 13, 18, 0.82)',
    borderRadius: 5,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  typePillText: {
    color: COLORS.secondaryAccent,
    fontSize: 9,
    fontWeight: '800',
  },
  indexBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    right: 4,
    backgroundColor: 'rgba(11, 13, 18, 0.82)',
    borderRadius: 5,
    paddingHorizontal: 4,
    paddingVertical: 1,
    alignItems: 'center',
  },
  indexText: {
    color: COLORS.white,
    fontSize: 9,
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
  pressed: {
    opacity: 0.78,
  },
});
