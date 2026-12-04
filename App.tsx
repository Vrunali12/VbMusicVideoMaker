/**
 * VB Music Video Maker
 *
 * @format
 */

import { useCallback, useEffect, useState } from 'react';
import { BackHandler, StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EditorScreen } from './src/screens/EditorScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { VideoTemplate } from './src/types/template';

function App() {
  const [selectedTemplate, setSelectedTemplate] =
    useState<VideoTemplate | null>(null);

  const handleSelectTemplate = useCallback((template: VideoTemplate) => {
    setSelectedTemplate(template);
  }, []);

  const handleBackToHome = useCallback(() => {
    setSelectedTemplate(null);
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (selectedTemplate) {
          setSelectedTemplate(null);
          return true;
        }
        return false;
      },
    );
    return () => subscription.remove();
  }, [selectedTemplate]);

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
        <HomeScreen onSelectTemplate={handleSelectTemplate} />
      )}
    </SafeAreaProvider>
  );
}

export default App;
