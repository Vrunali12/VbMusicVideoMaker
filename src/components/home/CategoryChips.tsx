import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { TEMPLATE_CATEGORIES } from '../../data/templates';
import { COLORS } from '../../theme/colors';
import { TemplateCategory } from '../../types/template';

interface CategoryChipsProps {
  selectedCategory: TemplateCategory;
  favoriteCount?: number;
  onSelectCategory: (category: TemplateCategory) => void;
}

export function CategoryChips({
  selectedCategory,
  favoriteCount = 0,
  onSelectCategory,
}: CategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}>
      {TEMPLATE_CATEGORIES.map(category => {
        const isActive = category === selectedCategory;
        const label =
          category === 'Favorites' && favoriteCount > 0
            ? `♥ Favorites (${favoriteCount})`
            : category === 'Favorites'
              ? '♥ Favorites'
              : category;
        return (
          <Pressable
            key={category}
            onPress={() => onSelectCategory(category)}
            style={({ pressed }) => [
              styles.chip,
              isActive && styles.chipActive,
              pressed && styles.chipPressed,
            ]}>
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 14,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  chipPressed: {
    opacity: 0.8,
  },
  chipText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: COLORS.white,
    fontWeight: '700',
  },
});
