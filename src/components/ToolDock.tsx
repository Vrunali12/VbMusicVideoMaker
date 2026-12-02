import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ASPECT_RATIO_OPTIONS, EDITOR_TABS } from '../constants/editorPresets';
import { COLORS } from '../theme/colors';
import { AspectRatio, EditorTab } from '../types/project';

interface ToolDockProps {
  activeTab: EditorTab;
  onSelectTab: (tab: EditorTab) => void;
  hasPhotos: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  aspectRatio: AspectRatio;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  onAddPhotos: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRemoveSelected: () => void;
  onClearAll: () => void;
}

const UPCOMING_TAB_COPY: Record<
  Exclude<EditorTab, 'photos'>,
  { title: string; description: string }
> = {
  music: {
    title: 'Music & Audio Timing (Step 2 / 3)',
    description:
      'Add bundled sample tracks or device audio files, adjust volume, and set the music start offset.',
  },
  transitions: {
    title: 'Slide Transitions (Step 4)',
    description:
      'Choose Fade, Slide, Zoom, or Wipe transitions between photos and preview them live.',
  },
  effects: {
    title: 'Visual Effects & Filters (Step 4)',
    description:
      'Apply Warm, Cool, Vintage, B&W, or Vibrant color grades to your video slides.',
  },
  timing: {
    title: 'Photo Duration & Sync (Step 2)',
    description:
      'Set global or per-photo slide duration and align photo timing with your music track.',
  },
};

export function ToolDock({
  activeTab,
  onSelectTab,
  hasPhotos,
  canMoveLeft,
  canMoveRight,
  aspectRatio,
  onChangeAspectRatio,
  onAddPhotos,
  onMoveLeft,
  onMoveRight,
  onRemoveSelected,
  onClearAll,
}: ToolDockProps) {
  return (
    <View style={styles.container}>
      {activeTab === 'photos' ? (
        <View style={styles.panel}>
          <View style={styles.actionRow}>
            <Pressable
              onPress={onAddPhotos}
              style={({ pressed }) => [
                styles.actionButton,
                styles.actionPrimary,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.actionPrimaryText}>+ Gallery Photos</Text>
            </Pressable>

            <Pressable
              onPress={onMoveLeft}
              disabled={!canMoveLeft}
              style={({ pressed }) => [
                styles.actionButton,
                !canMoveLeft && styles.actionDisabled,
                pressed && canMoveLeft && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.actionText,
                  !canMoveLeft && styles.actionTextDisabled,
                ]}>
                ← Move
              </Text>
            </Pressable>

            <Pressable
              onPress={onMoveRight}
              disabled={!canMoveRight}
              style={({ pressed }) => [
                styles.actionButton,
                !canMoveRight && styles.actionDisabled,
                pressed && canMoveRight && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.actionText,
                  !canMoveRight && styles.actionTextDisabled,
                ]}>
                Move →
              </Text>
            </Pressable>
          </View>

          <View style={styles.secondaryRow}>
            <View style={styles.ratioGroup}>
              <Text style={styles.ratioLabel}>Ratio</Text>
              {ASPECT_RATIO_OPTIONS.map(option => {
                const selected = option.key === aspectRatio;
                return (
                  <Pressable
                    key={option.key}
                    onPress={() => onChangeAspectRatio(option.key)}
                    style={[
                      styles.ratioChip,
                      selected && styles.ratioChipActive,
                    ]}>
                    <Text
                      style={[
                        styles.ratioChipText,
                        selected && styles.ratioChipTextActive,
                      ]}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {hasPhotos ? (
              <View style={styles.dangerGroup}>
                <Pressable
                  onPress={onRemoveSelected}
                  style={({ pressed }) => [
                    styles.smallButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.smallButtonText}>Remove</Text>
                </Pressable>
                <Pressable
                  onPress={onClearAll}
                  style={({ pressed }) => [
                    styles.smallButton,
                    styles.clearButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.clearButtonText}>Clear</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={styles.upcomingPanel}>
          <Text style={styles.upcomingTitle}>
            {UPCOMING_TAB_COPY[activeTab].title}
          </Text>
          <Text style={styles.upcomingDescription}>
            {UPCOMING_TAB_COPY[activeTab].description}
          </Text>
        </View>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabBar}>
        {EDITOR_TABS.map(tab => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelectTab(tab.key)}
              style={[styles.tabButton, isActive && styles.tabButtonActive]}>
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.label}
              </Text>
              {tab.badge ? (
                <Text style={styles.tabBadge}>{tab.badge}</Text>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  panel: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPrimary: {
    flex: 1.4,
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  actionDisabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.78,
  },
  actionPrimaryText: {
    color: COLORS.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  actionText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  actionTextDisabled: {
    color: COLORS.textMuted,
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ratioGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratioLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginRight: 2,
  },
  ratioChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ratioChipActive: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryAccent,
  },
  ratioChipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  ratioChipTextActive: {
    color: COLORS.textPrimary,
  },
  dangerGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  smallButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  smallButtonText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  clearButton: {
    borderColor: 'rgba(239, 68, 68, 0.45)',
  },
  clearButtonText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '600',
  },
  upcomingPanel: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  upcomingTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  upcomingDescription: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  tabBar: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabButtonActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  tabTextActive: {
    color: COLORS.white,
  },
  tabBadge: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
});
