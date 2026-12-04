import React, { ComponentRef, useRef } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  TEXT_ALIGNMENT_OPTIONS,
  TEXT_COLOR_SWATCHES,
  TEXT_POSITION_OPTIONS,
  TEXT_SIZE_OPTIONS,
  TEXT_STYLE_OPTIONS,
} from '../../constants/editorPresets';
import { COLORS } from '../../theme/colors';
import { EditableTextOverlay } from '../../types/project';

interface TextOverlayPanelProps {
  overlays: ReadonlyArray<EditableTextOverlay>;
  selectedOverlayId: string | null;
  allowTextEdit: boolean;
  isKeyboardVisible: boolean;
  onSelectOverlay: (id: string) => void;
  onUpdateOverlay: (
    id: string,
    patch: Partial<EditableTextOverlay>,
  ) => void;
  onResetOverlay: (id: string) => void;
}

export function TextOverlayPanel({
  overlays,
  selectedOverlayId,
  allowTextEdit,
  isKeyboardVisible,
  onSelectOverlay,
  onUpdateOverlay,
  onResetOverlay,
}: TextOverlayPanelProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const inputYRef = useRef(0);

  const activeOverlay =
    overlays.find(item => item.id === selectedOverlayId) ?? overlays[0];

  if (!activeOverlay) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>
          This template does not include editable text overlays.
        </Text>
      </View>
    );
  }

  const handleInputFocus = () => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, inputYRef.current - 6),
        animated: true,
      });
    }, 60);
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={[
        styles.scrollContainer,
        isKeyboardVisible && styles.scrollContainerCompact,
      ]}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.overlayTabs}>
          {overlays.map((item, index) => {
            const isActive = item.id === activeOverlay.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => onSelectOverlay(item.id)}
                style={[styles.overlayTab, isActive && styles.overlayTabActive]}>
                <Text
                  style={[
                    styles.overlayTabText,
                    isActive && styles.overlayTabTextActive,
                  ]}>
                  Text {index + 1} ({item.startTimeSec}s–{item.endTimeSec}s)
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.topActions}>
          {isKeyboardVisible ? (
            <Pressable
              onPress={() => Keyboard.dismiss()}
              style={({ pressed }) => [
                styles.doneBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.doneBtnText}>Done</Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => onResetOverlay(activeOverlay.id)}
            style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}>
            <Text style={styles.resetBtnText}>Reset</Text>
          </Pressable>
        </View>
      </View>

      <View
        onLayout={event => {
          inputYRef.current = event.nativeEvent.layout.y;
        }}>
        <TextInput
          value={activeOverlay.text}
          editable={allowTextEdit}
          onFocus={handleInputFocus}
          onChangeText={value =>
            onUpdateOverlay(activeOverlay.id, { text: value })
          }
          onSubmitEditing={() => Keyboard.dismiss()}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          placeholder="Enter overlay text..."
          placeholderTextColor={COLORS.textMuted}
          maxLength={48}
          style={styles.textInput}
        />
      </View>

      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.controlsStrip}>
        {TEXT_STYLE_OPTIONS.map(styleOpt => {
          const isSelected = activeOverlay.style === styleOpt.key;
          return (
            <Pressable
              key={styleOpt.key}
              onPress={() =>
                onUpdateOverlay(activeOverlay.id, { style: styleOpt.key })
              }
              style={[styles.chip, isSelected && styles.chipActive]}>
              <Text
                style={[styles.chipText, isSelected && styles.chipTextActive]}>
                {styleOpt.label}
              </Text>
            </Pressable>
          );
        })}

        <View style={styles.divider} />

        {TEXT_SIZE_OPTIONS.map(sizeOpt => {
          const isSelected = activeOverlay.fontSize === sizeOpt.size;
          return (
            <Pressable
              key={sizeOpt.label}
              onPress={() =>
                onUpdateOverlay(activeOverlay.id, { fontSize: sizeOpt.size })
              }
              style={[styles.chip, isSelected && styles.chipActive]}>
              <Text
                style={[styles.chipText, isSelected && styles.chipTextActive]}>
                {sizeOpt.label}
              </Text>
            </Pressable>
          );
        })}

        <View style={styles.divider} />

        {TEXT_ALIGNMENT_OPTIONS.map(alignOpt => {
          const isSelected = activeOverlay.alignment === alignOpt.key;
          return (
            <Pressable
              key={alignOpt.key}
              onPress={() =>
                onUpdateOverlay(activeOverlay.id, { alignment: alignOpt.key })
              }
              style={[styles.chip, isSelected && styles.chipActive]}>
              <Text
                style={[styles.chipText, isSelected && styles.chipTextActive]}>
                {alignOpt.label}
              </Text>
            </Pressable>
          );
        })}

        <View style={styles.divider} />

        {TEXT_POSITION_OPTIONS.map(posOpt => {
          const isSelected = activeOverlay.position === posOpt.key;
          return (
            <Pressable
              key={posOpt.key}
              onPress={() =>
                onUpdateOverlay(activeOverlay.id, { position: posOpt.key })
              }
              style={[styles.chip, isSelected && styles.chipActive]}>
              <Text
                style={[styles.chipText, isSelected && styles.chipTextActive]}>
                {posOpt.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.colorRow}>
        <Text style={styles.colorLabel}>Color</Text>
        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.swatchList}>
          {TEXT_COLOR_SWATCHES.map(hex => {
            const isSelected =
              activeOverlay.color.toUpperCase() === hex.toUpperCase();
            return (
              <Pressable
                key={hex}
                onPress={() => onUpdateOverlay(activeOverlay.id, { color: hex })}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: hex },
                  isSelected && styles.colorSwatchActive,
                ]}
              />
            );
          })}
        </ScrollView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    maxHeight: 220,
  },
  scrollContainerCompact: {
    maxHeight: 184,
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    gap: 8,
  },
  emptyBox: {
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  overlayTabs: {
    gap: 6,
  },
  overlayTab: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  overlayTabActive: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryAccent,
  },
  overlayTabText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  overlayTabTextActive: {
    color: COLORS.textPrimary,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  doneBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  doneBtnText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  resetBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  resetBtnText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  textInput: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  controlsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  chipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  chipTextActive: {
    color: COLORS.accent,
  },
  divider: {
    width: 1,
    height: 18,
    backgroundColor: COLORS.border,
    marginHorizontal: 2,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  colorLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  swatchList: {
    gap: 8,
    alignItems: 'center',
  },
  colorSwatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  colorSwatchActive: {
    borderWidth: 2.5,
    borderColor: COLORS.accent,
    transform: [{ scale: 1.1 }],
  },
  pressed: {
    opacity: 0.78,
  },
});
