import { TemplateCategory, VideoTemplate } from '../types/template';

export function filterTemplatesByCategory(
  templates: ReadonlyArray<VideoTemplate>,
  category: TemplateCategory,
  favoriteIds: ReadonlyArray<string> = [],
): VideoTemplate[] {
  if (category === 'All') {
    return [...templates];
  }
  if (category === 'Favorites') {
    const favSet = new Set(favoriteIds);
    return templates.filter(item => favSet.has(item.id));
  }
  if (category === 'Trending') {
    return templates.filter(
      item => item.isTrending || item.tags.includes('Trending'),
    );
  }
  return templates.filter(
    item => item.category === category || item.tags.includes(category),
  );
}

export function resolveRecentTemplates(
  templates: ReadonlyArray<VideoTemplate>,
  recentIds: ReadonlyArray<string>,
): VideoTemplate[] {
  const map = new Map(templates.map(item => [item.id, item]));
  const result: VideoTemplate[] = [];
  for (const id of recentIds) {
    const match = map.get(id);
    if (match) {
      result.push(match);
    }
  }
  return result;
}
