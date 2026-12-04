import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { TRANSITION_OPTIONS } from '../../constants/editorPresets';
import { COLORS } from '../../theme/colors';
import { TemplateSlotState, TransitionType } from '../../types/project';
import { formatTransitionLabel } from '../../utils/templateUtils';

interface TransitionsPanelProps {
  selectedSlotState: TemplateSlotState;
  defaultTransition: TransitionType;
  onSelectTransition: (transition: TransitionType) => void;
  onApplyToAll: () => void;
  onReplayTransition: () => void;
  onResetSlotTransition: () => void;
}

export function TransitionsPanel({
  selectedSlotState,
  defaultTransition,
  onSelectTransition,
  onApplyToAll,
  onReplayTransition,
  onResetSlotTransition,
}: TransitionsPanelProps) {
  const { slot } = selectedSlotState;
  const isModified = slot.transition !== defaultTransition;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            Slot #{slot.index} Transition · {formatTransitionLabel(slot.transition)}
          </Text>
          <Text style={styles.subtitle}>
            Template default: {formatTransitionLabel(defaultTransition)}
          </Text>
        </View>

        <View style={styles.actionGroup}>
          <Pressable
            onPress={onReplayTransition}
            style={({ pressed }) => [
              styles.smallBtn,
              styles.replayBtn,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.replayBtnText}>▶ Replay</Text>
          </Pressable>

          <Pressable
            onPress={onApplyToAll}
            style={({ pressed }) => [styles.smallBtn, pressed && styles.pressed]}>
            <Text style={styles.smallBtnText}>Apply All</Text>
          </Pressable>

          {isModified ? (
            <Pressable
              onPress={onResetSlotTransition}
              style={({ pressed }) => [
                styles.smallBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.smallBtnText}>Reset</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.optionsRow}>
        {TRANSITION_OPTIONS.map(option => {
          const isSelected = option.key === slot.transition;
          const isDefault = option.key === defaultTransition;

          return (
            <Pressable
              key={option.key}
              onPress={() => onSelectTransition(option.key)}
              style={({ pressed }) => [
                styles.optionChip,
                isSelected && styles.optionChipActive,
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.optionText,
                  isSelected && styles.optionTextActive,
                ]}>
                {option.label}
              </Text>
              {isDefault ? <View style={styles.defaultDot} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  actionGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  smallBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  smallBtnText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  replayBtn: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryAccent,
  },
  replayBtnText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  optionsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  optionChipActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  optionText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  optionTextActive: {
    color: COLORS.accent,
  },
  defaultDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.secondaryAccent,
  },
  pressed: {
    opacity: 0.78,
  },
});
