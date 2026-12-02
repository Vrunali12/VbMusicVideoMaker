import React, { useCallback, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderBar } from '../components/HeaderBar';
import { PhotoStrip } from '../components/PhotoStrip';
import { PreviewStage } from '../components/PreviewStage';
import { ToolDock } from '../components/ToolDock';
import { DEFAULT_PHOTO_DURATION_SEC } from '../constants/editorPresets';
import { pickGalleryPhotos } from '../services/photoPicker';
import { COLORS } from '../theme/colors';
import { AspectRatio, EditorTab, VideoProject } from '../types/project';
import { VideoTemplate } from '../types/template';

interface EditorScreenProps {
  initialTemplate?: VideoTemplate | null;
  onBackToHome?: () => void;
}

function createInitialProject(template?: VideoTemplate | null): VideoProject {
  return {
    photos: [],
    selectedPhotoId: null,
    music: null,
    defaultPhotoDurationSec:
      template?.defaultDurationSec ?? DEFAULT_PHOTO_DURATION_SEC,
    aspectRatio: template?.aspectRatio ?? '9:16',
  };
}

export function EditorScreen({
  initialTemplate,
  onBackToHome,
}: EditorScreenProps) {
  const safeAreaInsets = useSafeAreaInsets();
  const [project, setProject] = useState<VideoProject>(() =>
    createInitialProject(initialTemplate),
  );
  const [activeTab, setActiveTab] = useState<EditorTab>('photos');

  const selectedIndex = useMemo(
    () => project.photos.findIndex(item => item.id === project.selectedPhotoId),
    [project.photos, project.selectedPhotoId],
  );

  const selectedPhoto =
    selectedIndex >= 0 ? project.photos[selectedIndex] : null;

  const totalDurationSec = useMemo(
    () => project.photos.reduce((sum, item) => sum + item.durationSec, 0),
    [project.photos],
  );

  const handleAddPhotos = useCallback(async () => {
    const result = await pickGalleryPhotos(project.defaultPhotoDurationSec);

    if (result.error) {
      Alert.alert('Photo Selection Error', result.error);
      return;
    }

    if (result.cancelled || result.photos.length === 0) {
      return;
    }

    setProject(prev => {
      const themedPhotos = result.photos.map(photo => ({
        ...photo,
        transition: initialTemplate?.transition ?? photo.transition,
        effect: initialTemplate?.effect ?? photo.effect,
      }));
      const nextPhotos = [...prev.photos, ...themedPhotos];
      const nextSelectedId = prev.selectedPhotoId ?? themedPhotos[0].id;
      return {
        ...prev,
        photos: nextPhotos,
        selectedPhotoId: nextSelectedId,
      };
    });
    setActiveTab('photos');
  }, [
    initialTemplate?.effect,
    initialTemplate?.transition,
    project.defaultPhotoDurationSec,
  ]);

  const handleSelectPhoto = useCallback((id: string) => {
    setProject(prev => ({ ...prev, selectedPhotoId: id }));
  }, []);

  const handleRemovePhoto = useCallback((id: string) => {
    setProject(prev => {
      const removeIdx = prev.photos.findIndex(p => p.id === id);
      if (removeIdx < 0) {
        return prev;
      }

      const nextPhotos = prev.photos.filter(p => p.id !== id);
      let nextSelectedId = prev.selectedPhotoId;

      if (prev.selectedPhotoId === id) {
        const fallback = nextPhotos[removeIdx] ?? nextPhotos[removeIdx - 1];
        nextSelectedId = fallback ? fallback.id : null;
      }

      return {
        ...prev,
        photos: nextPhotos,
        selectedPhotoId: nextSelectedId,
      };
    });
  }, []);

  const handleMoveSelected = useCallback((direction: -1 | 1) => {
    setProject(prev => {
      const idx = prev.photos.findIndex(p => p.id === prev.selectedPhotoId);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= prev.photos.length) {
        return prev;
      }

      const nextPhotos = [...prev.photos];
      const [moved] = nextPhotos.splice(idx, 1);
      nextPhotos.splice(targetIdx, 0, moved);

      return {
        ...prev,
        photos: nextPhotos,
      };
    });
  }, []);

  const handleClearAll = useCallback(() => {
    Alert.alert(
      'Clear Timeline',
      'Remove all selected photos from this project?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () =>
            setProject(prev => ({
              ...prev,
              photos: [],
              selectedPhotoId: null,
            })),
        },
      ],
    );
  }, []);

  const handleChangeAspectRatio = useCallback((ratio: AspectRatio) => {
    setProject(prev => ({ ...prev, aspectRatio: ratio }));
  }, []);

  const handleExportPress = useCallback(() => {
    if (project.photos.length === 0) {
      Alert.alert(
        'Select Photos First',
        'Pick at least one photo from your gallery before building your video.',
      );
      return;
    }

    Alert.alert(
      'MP4 Export Coming in Step 5',
      'Your selected photos are ready. In the upcoming milestones we will add duration timing, music, transitions/effects, live preview, and real MP4 export to your gallery.',
    );
  }, [project.photos.length]);

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: safeAreaInsets.top,
          paddingBottom: safeAreaInsets.bottom,
        },
      ]}>
      <HeaderBar
        photoCount={project.photos.length}
        totalDurationSec={totalDurationSec}
        templateTitle={initialTemplate?.title}
        onBack={onBackToHome}
        onPressExport={handleExportPress}
      />

      <PreviewStage
        selectedPhoto={selectedPhoto}
        selectedIndex={selectedIndex}
        totalPhotos={project.photos.length}
        aspectRatio={project.aspectRatio}
        onAddPhotos={handleAddPhotos}
      />

      <PhotoStrip
        photos={project.photos}
        selectedPhotoId={project.selectedPhotoId}
        onSelectPhoto={handleSelectPhoto}
        onRemovePhoto={handleRemovePhoto}
        onAddPhotos={handleAddPhotos}
      />

      <ToolDock
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasPhotos={project.photos.length > 0}
        canMoveLeft={selectedIndex > 0}
        canMoveRight={
          selectedIndex >= 0 && selectedIndex < project.photos.length - 1
        }
        aspectRatio={project.aspectRatio}
        onChangeAspectRatio={handleChangeAspectRatio}
        onAddPhotos={handleAddPhotos}
        onMoveLeft={() => handleMoveSelected(-1)}
        onMoveRight={() => handleMoveSelected(1)}
        onRemoveSelected={() => {
          if (project.selectedPhotoId) {
            handleRemovePhoto(project.selectedPhotoId);
          }
        }}
        onClearAll={handleClearAll}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
