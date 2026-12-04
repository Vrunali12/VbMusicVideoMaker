import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CategoryChips } from '../components/home/CategoryChips';
import { FeaturedTemplateBanner } from '../components/home/FeaturedTemplateBanner';
import { HomeHeader } from '../components/home/HomeHeader';
import { TemplateCard } from '../components/home/TemplateCard';
import { TemplatePreviewModal } from '../components/home/TemplatePreviewModal';
import { SAMPLE_TEMPLATES } from '../data/templates';
import { COLORS } from '../theme/colors';
import { TemplateCategory, VideoTemplate } from '../types/template';

interface HomeScreenProps {
  onSelectTemplate: (template: VideoTemplate) => void;
}

const HORIZONTAL_PADDING = 16;
const COLUMN_GAP = 12;

export function HomeScreen({ onSelectTemplate }: HomeScreenProps) {
  const safeAreaInsets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [selectedCategory, setSelectedCategory] =
    useState<TemplateCategory>('All');
  const [previewTemplate, setPreviewTemplate] = useState<VideoTemplate | null>(
    null,
  );

  const cardWidth = useMemo(() => {
    const availableWidth = width - HORIZONTAL_PADDING * 2 - COLUMN_GAP;
    return Math.floor(availableWidth / 2);
  }, [width]);

  const featuredTemplate = useMemo(
    () =>
      SAMPLE_TEMPLATES.find(item => item.isFeatured) ?? SAMPLE_TEMPLATES[0],
    [],
  );

  const filteredTemplates = useMemo(() => {
    if (selectedCategory === 'All') {
      return SAMPLE_TEMPLATES;
    }
    if (selectedCategory === 'Trending') {
      return SAMPLE_TEMPLATES.filter(
        item => item.isTrending || item.tags.includes('Trending'),
      );
    }
    return SAMPLE_TEMPLATES.filter(
      item =>
        item.category === selectedCategory ||
        item.tags.includes(selectedCategory),
    );
  }, [selectedCategory]);

  const handleUseTemplate = useCallback(
    (template: VideoTemplate) => {
      setPreviewTemplate(null);
      onSelectTemplate(template);
    },
    [onSelectTemplate],
  );

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: safeAreaInsets.top,
          paddingBottom: safeAreaInsets.bottom,
        },
      ]}>
      <HomeHeader templateCount={SAMPLE_TEMPLATES.length} />

      <FlatList
        data={filteredTemplates}
        keyExtractor={item => item.id}
        numColumns={2}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <FeaturedTemplateBanner
              template={featuredTemplate}
              onPreviewTemplate={setPreviewTemplate}
            />

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Ready-Made Templates</Text>
              <Text style={styles.sectionCount}>
                {filteredTemplates.length} templates
              </Text>
            </View>

            <CategoryChips
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />
          </View>
        }
        renderItem={({ item }) => (
          <TemplateCard
            template={item}
            cardWidth={cardWidth}
            onPress={setPreviewTemplate}
          />
        )}
      />

      <TemplatePreviewModal
        template={previewTemplate}
        onClose={() => setPreviewTemplate(null)}
        onUseTemplate={handleUseTemplate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingTop: 16,
    paddingBottom: 24,
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionCount: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
});
