import {
  SAMPLE_TEMPLATES,
  TEMPLATE_CATEGORIES,
} from '../src/data/templates';
import {
  loadTemplatePreferences,
  pushRecentIdList,
  saveFavoriteTemplateIds,
  saveRecentTemplateIds,
  toggleFavoriteIdList,
} from '../src/services/templatePreferences';
import { buildExportConfig } from '../src/services/videoExporter';
import { createProjectFromTemplate } from '../src/utils/projectValidation';
import {
  filterTemplatesByCategory,
  resolveRecentTemplates,
} from '../src/utils/templateFilter';

const EXPECTED_EXISTING_IDS = [
  'tpl_neon_beat_reel',
  'tpl_romantic_story',
  'tpl_birthday_bash',
  'tpl_cinematic_horizon',
  'tpl_travel_wanderlust',
  'tpl_festival_lights',
  'tpl_friends_squad',
  'tpl_couple_vintage',
];

const EXPECTED_NEW_IDS = [
  'tpl_romantic_memories',
  'tpl_birthday_celebration',
  'tpl_friends_forever',
  'tpl_travel_cinematic',
  'tpl_beat_sync_reel',
  'tpl_festival_memories',
  'tpl_minimal_aesthetic',
  'tpl_cinematic_story',
];

describe('Milestone 6 Template Catalog, Categories, Favorites & Recent History', () => {
  it('preserves all 8 original templates and adds 8 new unique templates (16 total)', () => {
    expect(SAMPLE_TEMPLATES).toHaveLength(16);
    const ids = SAMPLE_TEMPLATES.map(t => t.id);
    expect(new Set(ids).size).toBe(16);

    for (const oldId of EXPECTED_EXISTING_IDS) {
      expect(ids).toContain(oldId);
    }
    for (const newId of EXPECTED_NEW_IDS) {
      expect(ids).toContain(newId);
    }

    // Distinct thumbnail assets across all 16 templates
    const thumbnails = SAMPLE_TEMPLATES.map(t => t.thumbnail);
    expect(new Set(thumbnails).size).toBe(16);
  });

  it('includes Favorites and Aesthetic categories and filters every category cleanly', () => {
    expect(TEMPLATE_CATEGORIES).toContain('Favorites');
    expect(TEMPLATE_CATEGORIES).toContain('Aesthetic');

    expect(filterTemplatesByCategory(SAMPLE_TEMPLATES, 'All')).toHaveLength(16);

    for (const category of TEMPLATE_CATEGORIES) {
      if (category === 'All' || category === 'Favorites') {
        continue;
      }
      const matches = filterTemplatesByCategory(SAMPLE_TEMPLATES, category);
      expect(matches.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('manages Favorites and deduplicated Recently Used history with local persistence', async () => {
    let favs = toggleFavoriteIdList([], 'tpl_romantic_memories');
    favs = toggleFavoriteIdList(favs, 'tpl_travel_cinematic');
    expect(favs).toEqual(['tpl_travel_cinematic', 'tpl_romantic_memories']);
    expect(
      filterTemplatesByCategory(SAMPLE_TEMPLATES, 'Favorites', favs).map(
        t => t.id,
      ),
    ).toEqual(['tpl_romantic_memories', 'tpl_travel_cinematic']);

    favs = toggleFavoriteIdList(favs, 'tpl_romantic_memories');
    expect(favs).toEqual(['tpl_travel_cinematic']);

    let recents = pushRecentIdList([], 'tpl_beat_sync_reel');
    recents = pushRecentIdList(recents, 'tpl_minimal_aesthetic');
    recents = pushRecentIdList(recents, 'tpl_beat_sync_reel');
    expect(recents).toEqual(['tpl_beat_sync_reel', 'tpl_minimal_aesthetic']);
    expect(
      resolveRecentTemplates(SAMPLE_TEMPLATES, recents).map(t => t.id),
    ).toEqual(['tpl_beat_sync_reel', 'tpl_minimal_aesthetic']);

    await saveFavoriteTemplateIds(favs);
    await saveRecentTemplateIds(recents);
    const loaded = await loadTemplatePreferences();
    expect(loaded.favoriteIds).toEqual(favs);
    expect(loaded.recentIds).toEqual(recents);
  });

  it('builds valid projects and MP4 export configurations for all 16 old and new templates', () => {
    for (const template of SAMPLE_TEMPLATES) {
      const baseProject = createProjectFromTemplate(template);
      expect(baseProject.slots.length).toBeGreaterThanOrEqual(4);
      expect(baseProject.music).not.toBeNull();
      expect(template.defaultMusic.recommendedCategory).toBeTruthy();

      const filledSlots = baseProject.slots.map((item, idx) => ({
        ...item,
        media: {
          id: `${template.id}_${idx}`,
          uri: `file:///storage/${template.id}_${idx}.${item.slot.acceptedType === 'video' ? 'mp4' : 'jpg'}`,
          fileName: `clip_${idx}`,
          kind: (item.slot.acceptedType === 'video' ? 'video' : 'photo') as
            | 'video'
            | 'photo',
        },
      }));

      const config = buildExportConfig(
        { ...baseProject, slots: filledSlots },
        '1080p',
      );
      expect(config.slots).toHaveLength(template.slots.length);
      expect(config.textOverlays.length).toBeGreaterThanOrEqual(1);
      expect(config.music?.rawResourceName).toBeDefined();

      // Integrity audit across all 16 templates: unique slot/overlay IDs and valid timing bounds
      const slotIds = template.slots.map(s => s.id);
      expect(new Set(slotIds).size).toBe(template.slots.length);
      const overlayIds = template.textOverlays.map(o => o.id);
      expect(new Set(overlayIds).size).toBe(template.textOverlays.length);
      const totalSec = template.slots.reduce((sum, s) => sum + s.durationSec, 0);
      for (const s of template.slots) {
        expect(s.durationSec).toBeGreaterThanOrEqual(0.6);
      }
      for (const ov of template.textOverlays) {
        expect(ov.startTimeSec).toBeGreaterThanOrEqual(0);
        expect(ov.endTimeSec).toBeGreaterThan(ov.startTimeSec);
        expect(ov.endTimeSec).toBeLessThanOrEqual(Number((totalSec + 0.05).toFixed(2)));
      }
    }
  });
});
