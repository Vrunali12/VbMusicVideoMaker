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

type AppRoute = 'home' | 'editor';

function App() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [activeTemplate, setActiveTemplate] = useState<VideoTemplate | null>(
    null,
  );

  const handleStartBlankProject = useCallback(() => {
    setActiveTemplate(null);
    setRoute('editor');
  }, []);

  const handleSelectTemplate = useCallback((template: VideoTemplate) => {
    setActiveTemplate(template);
    setRoute('editor');
  }, []);

  const handleBackToHome = useCallback(() => {
    setRoute('home');
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (route === 'editor') {
          setRoute('home');
          return true;
        }
        return false;
      },
    );
    return () => subscription.remove();
  }, [route]);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      {route === 'home' ? (
        <HomeScreen
          onStartBlankProject={handleStartBlankProject}
          onSelectTemplate={handleSelectTemplate}
        />
      ) : (
        <EditorScreen
          key={activeTemplate?.id ?? 'blank'}
          initialTemplate={activeTemplate}
          onBackToHome={handleBackToHome}
        />
      )}
    </SafeAreaProvider>
  );
}

export default App;
