import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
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
import {
  filterTemplatesByCategory,
  resolveRecentTemplates,
} from '../utils/templateFilter';
import { getTemplateSummary } from '../utils/templateUtils';

interface HomeScreenProps {
  favoriteIds?: ReadonlyArray<string>;
  recentIds?: ReadonlyArray<string>;
  onToggleFavorite?: (templateId: string) => void;
  onSelectTemplate: (template: VideoTemplate) => void;
}

const HORIZONTAL_PADDING = 16;
const COLUMN_GAP = 12;

export function HomeScreen({
  favoriteIds = [],
  recentIds = [],
  onToggleFavorite,
  onSelectTemplate,
}: HomeScreenProps) {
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

  const recentTemplates = useMemo(
    () => resolveRecentTemplates(SAMPLE_TEMPLATES, recentIds),
    [recentIds],
  );

  const filteredTemplates = useMemo(
    () =>
      filterTemplatesByCategory(SAMPLE_TEMPLATES, selectedCategory, favoriteIds),
    [favoriteIds, selectedCategory],
  );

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

            {recentTemplates.length > 0 ? (
              <View style={styles.recentSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Recently Used</Text>
                  <Text style={styles.sectionCount}>
                    {recentTemplates.length} recent
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.recentRow}>
                  {recentTemplates.map(item => {
                    const sum = getTemplateSummary(item);
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => setPreviewTemplate(item)}
                        style={({ pressed }) => [
                          styles.recentCard,
                          pressed && styles.pressed,
                        ]}>
                        <Image
                          source={item.thumbnail}
                          style={styles.recentThumb}
                          resizeMode="cover"
                        />
                        <View style={styles.recentMeta}>
                          <Text style={styles.recentTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={styles.recentSub} numberOfLines={1}>
                            {sum.totalSlots} slots · {sum.totalDurationSec}s
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Ready-Made Templates</Text>
              <Text style={styles.sectionCount}>
                {filteredTemplates.length} templates
              </Text>
            </View>

            <CategoryChips
              selectedCategory={selectedCategory}
              favoriteCount={favoriteIds.length}
              onSelectCategory={setSelectedCategory}
            />
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>
              {selectedCategory === 'Favorites'
                ? 'No Favorite Templates Yet'
                : 'No Matching Templates'}
            </Text>
            <Text style={styles.emptySub}>
              {selectedCategory === 'Favorites'
                ? 'Tap the ♥ heart on any template card or preview to save it here.'
                : 'Try switching to another category above.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TemplateCard
            template={item}
            cardWidth={cardWidth}
            isFavorite={favoriteIds.includes(item.id)}
            onPress={setPreviewTemplate}
            onToggleFavorite={onToggleFavorite}
          />
        )}
      />

      <TemplatePreviewModal
        template={previewTemplate}
        isFavorite={
          previewTemplate ? favoriteIds.includes(previewTemplate.id) : false
        }
        onToggleFavorite={onToggleFavorite}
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
  recentSection: {
    marginBottom: 14,
  },
  recentRow: {
    gap: 10,
    paddingBottom: 4,
  },
  recentCard: {
    width: 158,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 7,
  },
  recentThumb: {
    width: 42,
    height: 52,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
  },
  recentMeta: {
    flex: 1,
    gap: 2,
  },
  recentTitle: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  recentSub: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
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
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
});
