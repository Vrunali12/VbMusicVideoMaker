import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { EFFECT_OPTIONS } from '../../constants/editorPresets';
import { COLORS } from '../../theme/colors';
import { EffectType, TemplateSlotState } from '../../types/project';
import { formatEffectLabel } from '../../utils/templateUtils';

interface EffectsPanelProps {
  selectedSlotState: TemplateSlotState;
  defaultEffect: EffectType;
  onSelectEffect: (effect: EffectType) => void;
  onApplyToAll: () => void;
  onResetSlotEffect: () => void;
}

const EFFECT_SWATCH_COLORS: Record<EffectType, string> = {
  none: '#64748B',
  cinematic: '#0EA5E9',
  glow: '#FDE047',
  lightLeak: '#FB7185',
  vintage: '#D97706',
  flash: '#F8FAFC',
  warm: '#F97316',
  cool: '#38BDF8',
  bw: '#94A3B8',
  vibrant: '#EC4899',
};

export function EffectsPanel({
  selectedSlotState,
  defaultEffect,
  onSelectEffect,
  onApplyToAll,
  onResetSlotEffect,
}: EffectsPanelProps) {
  const { slot } = selectedSlotState;
  const isModified = slot.effect !== defaultEffect;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>
            Slot #{slot.index} Effect · {formatEffectLabel(slot.effect)}
          </Text>
          <Text style={styles.subtitle}>
            Template default: {formatEffectLabel(defaultEffect)}
          </Text>
        </View>

        <View style={styles.actionGroup}>
          <Pressable
            onPress={onApplyToAll}
            style={({ pressed }) => [styles.smallBtn, pressed && styles.pressed]}>
            <Text style={styles.smallBtnText}>Apply All</Text>
          </Pressable>

          {isModified ? (
            <Pressable
              onPress={onResetSlotEffect}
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
        {EFFECT_OPTIONS.map(option => {
          const isSelected = option.key === slot.effect;
          const isDefault = option.key === defaultEffect;

          return (
            <Pressable
              key={option.key}
              onPress={() => onSelectEffect(option.key)}
              style={({ pressed }) => [
                styles.optionChip,
                isSelected && styles.optionChipActive,
                pressed && styles.pressed,
              ]}>
              <View
                style={[
                  styles.swatchDot,
                  { backgroundColor: EFFECT_SWATCH_COLORS[option.key] },
                ]}
              />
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
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  optionChipActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  swatchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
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
