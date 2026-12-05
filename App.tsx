/**
 * VB Music Video Maker
 *
 * @format
 */

import { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EditorScreen } from './src/screens/EditorScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import {
  loadTemplatePreferences,
  pushRecentIdList,
  saveFavoriteTemplateIds,
  saveRecentTemplateIds,
  toggleFavoriteIdList,
} from './src/services/templatePreferences';
import { VideoTemplate } from './src/types/template';

function App() {
  const [selectedTemplate, setSelectedTemplate] =
    useState<VideoTemplate | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    loadTemplatePreferences().then(prefs => {
      if (!mounted) {
        return;
      }
      setFavoriteIds(prefs.favoriteIds);
      setRecentIds(prefs.recentIds);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleToggleFavorite = useCallback((templateId: string) => {
    setFavoriteIds(prev => {
      const next = toggleFavoriteIdList(prev, templateId);
      saveFavoriteTemplateIds(next).catch(() => {});
      return next;
    });
  }, []);

  const handleSelectTemplate = useCallback((template: VideoTemplate) => {
    setRecentIds(prev => {
      const next = pushRecentIdList(prev, template.id);
      saveRecentTemplateIds(next).catch(() => {});
      return next;
    });
    setSelectedTemplate(template);
  }, []);

  const handleBackToHome = useCallback(() => {
    setSelectedTemplate(null);
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      {selectedTemplate ? (
        <EditorScreen
          key={selectedTemplate.id}
          template={selectedTemplate}
          onBackToHome={handleBackToHome}
        />
      ) : (
        <HomeScreen
          favoriteIds={favoriteIds}
          recentIds={recentIds}
          onToggleFavorite={handleToggleFavorite}
          onSelectTemplate={handleSelectTemplate}
        />
      )}
    </SafeAreaProvider>
  );
}

export default App;
