import React, { ComponentRef, useRef, useState } from 'react';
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
  TEXT_BACKGROUND_OPTIONS,
  TEXT_COLOR_SWATCHES,
  TEXT_POSITION_OPTIONS,
  TEXT_STYLE_OPTIONS,
} from '../../constants/editorPresets';
import { COLORS } from '../../theme/colors';
import { EditableTextOverlay } from '../../types/project';
import {
  clampNumber,
  MAX_TEXT_FONT_SIZE,
  MAX_TEXT_LAYERS,
  MIN_TEXT_FONT_SIZE,
  positionPresetToNormalizedY,
  sortOverlaysByZIndex,
  updateOverlayTiming,
} from '../../utils/textLayerLayout';

type TextSubTab = 'style' | 'color' | 'timing';

interface TextOverlayPanelProps {
  overlays: ReadonlyArray<EditableTextOverlay>;
  selectedOverlayId: string | null;
  allowTextEdit: boolean;
  isKeyboardVisible: boolean;
  totalDurationSec: number;
  selectedSlotStartSec: number;
  selectedSlotEndSec: number;
  onSelectOverlay: (id: string) => void;
  onAddOverlay: () => void;
  onDuplicateOverlay: (id: string) => void;
  onDeleteOverlay: (id: string) => void;
  onBringOverlayForward: (id: string) => void;
  onUpdateOverlay: (
    id: string,
    patch: Partial<EditableTextOverlay>,
  ) => void;
  onResetAllOverlays: () => void;
}

const QUICK_SIZES = [
  { label: 'S', size: 15 },
  { label: 'M', size: 22 },
  { label: 'L', size: 30 },
  { label: 'XL', size: 40 },
];

export function TextOverlayPanel({
  overlays,
  selectedOverlayId,
  allowTextEdit,
  isKeyboardVisible,
  totalDurationSec,
  selectedSlotStartSec,
  selectedSlotEndSec,
  onSelectOverlay,
  onAddOverlay,
  onDuplicateOverlay,
  onDeleteOverlay,
  onBringOverlayForward,
  onUpdateOverlay,
  onResetAllOverlays,
}: TextOverlayPanelProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const inputYRef = useRef(0);
  const [subTab, setSubTab] = useState<TextSubTab>('style');

  const orderedOverlays = sortOverlaysByZIndex(overlays);
  const activeOverlay =
    orderedOverlays.find(item => item.id === selectedOverlayId) ??
    orderedOverlays[0] ??
    null;

  const handleInputFocus = () => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, inputYRef.current - 6),
        animated: true,
      });
    }, 60);
  };

  const canAddMore = overlays.length < MAX_TEXT_LAYERS;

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
      <View style={styles.layerBarRow}>
        <Pressable
          onPress={onAddOverlay}
          disabled={!allowTextEdit || !canAddMore}
          style={({ pressed }) => [
            styles.addTextBtn,
            (!allowTextEdit || !canAddMore) && styles.disabledBtn,
            pressed && styles.pressed,
          ]}>
          <Text style={styles.addTextBtnLabel}>+ Add Text</Text>
        </Pressable>

        <ScrollView
          horizontal
          keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.layerTabs}>
          {orderedOverlays.map((item, index) => {
            const isActive = activeOverlay?.id === item.id;
            const snippet = item.text.trim() || 'Empty';
            return (
              <Pressable
                key={item.id}
                onPress={() => onSelectOverlay(item.id)}
                style={[
                  styles.layerChip,
                  isActive && styles.layerChipActive,
                  !item.visible && styles.layerChipHidden,
                ]}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.layerChipTitle,
                    isActive && styles.layerChipTitleActive,
                  ]}>
                  T{index + 1} · {snippet}
                </Text>
                <Text style={styles.layerChipTime}>
                  {item.startTimeSec}s–{item.endTimeSec}s
                  {!item.visible ? ' · Off' : ''}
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
          ) : (
            <Pressable
              onPress={onResetAllOverlays}
              style={({ pressed }) => [
                styles.resetBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.resetBtnText}>Reset</Text>
            </Pressable>
          )}
        </View>
      </View>

      {!activeOverlay ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            No text layers added. Tap "+ Add Text" to add multi-layer titles
            anywhere on the video canvas.
          </Text>
        </View>
      ) : (
        <>
          <View
            onLayout={event => {
              inputYRef.current = event.nativeEvent.layout.y;
            }}
            style={styles.inputActionsRow}>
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
              placeholder="Type caption here..."
              placeholderTextColor={COLORS.textMuted}
              maxLength={64}
              style={styles.textInput}
            />

            <Pressable
              onPress={() => onDuplicateOverlay(activeOverlay.id)}
              disabled={!canAddMore}
              style={({ pressed }) => [
                styles.miniIconBtn,
                !canAddMore && styles.disabledBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.miniIconText}>Copy</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                onUpdateOverlay(activeOverlay.id, {
                  visible: !activeOverlay.visible,
                })
              }
              style={({ pressed }) => [
                styles.miniIconBtn,
                !activeOverlay.visible && styles.miniIconBtnMuted,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.miniIconText}>
                {activeOverlay.visible ? 'Hide' : 'Show'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => onDeleteOverlay(activeOverlay.id)}
              style={({ pressed }) => [
                styles.deleteIconBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.deleteIconText}>Del</Text>
            </Pressable>
          </View>

          <View style={styles.subTabRow}>
            {(
              [
                { key: 'style', label: 'Style & Align' },
                { key: 'color', label: 'Size & Color' },
                {
                  key: 'timing',
                  label: `Timing (${(activeOverlay.endTimeSec - activeOverlay.startTimeSec).toFixed(1)}s)`,
                },
              ] as const
            ).map(tab => {
              const active = subTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setSubTab(tab.key)}
                  style={[styles.subTabBtn, active && styles.subTabBtnActive]}>
                  <Text
                    style={[
                      styles.subTabLabel,
                      active && styles.subTabLabelActive,
                    ]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {subTab === 'style' ? (
            <View style={styles.subSection}>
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
                        onUpdateOverlay(activeOverlay.id, {
                          style: styleOpt.key,
                        })
                      }
                      style={[styles.chip, isSelected && styles.chipActive]}>
                      <Text
                        style={[
                          styles.chipText,
                          isSelected && styles.chipTextActive,
                        ]}>
                        {styleOpt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.controlsStrip}>
                {TEXT_ALIGNMENT_OPTIONS.map(alignOpt => {
                  const isSelected = activeOverlay.alignment === alignOpt.key;
                  return (
                    <Pressable
                      key={alignOpt.key}
                      onPress={() =>
                        onUpdateOverlay(activeOverlay.id, {
                          alignment: alignOpt.key,
                        })
                      }
                      style={[styles.chip, isSelected && styles.chipActive]}>
                      <Text
                        style={[
                          styles.chipText,
                          isSelected && styles.chipTextActive,
                        ]}>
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
                        onUpdateOverlay(activeOverlay.id, {
                          position: posOpt.key,
                          x: 0.5,
                          y: positionPresetToNormalizedY(posOpt.key),
                        })
                      }
                      style={[styles.chip, isSelected && styles.chipActive]}>
                      <Text
                        style={[
                          styles.chipText,
                          isSelected && styles.chipTextActive,
                        ]}>
                        {posOpt.label}
                      </Text>
                    </Pressable>
                  );
                })}

                {overlays.length > 1 ? (
                  <>
                    <View style={styles.divider} />
                    <Pressable
                      onPress={() => onBringOverlayForward(activeOverlay.id)}
                      style={styles.chip}>
                      <Text style={styles.chipText}>Front ↑</Text>
                    </Pressable>
                  </>
                ) : null}
              </ScrollView>
            </View>
          ) : null}

          {subTab === 'color' ? (
            <View style={styles.subSection}>
              <View style={styles.inlineRow}>
                <Text style={styles.rowLabel}>Size</Text>
                <Pressable
                  onPress={() =>
                    onUpdateOverlay(activeOverlay.id, {
                      fontSize: Number(
                        clampNumber(
                          activeOverlay.fontSize - 2,
                          MIN_TEXT_FONT_SIZE,
                          MAX_TEXT_FONT_SIZE,
                        ).toFixed(1),
                      ),
                    })
                  }
                  style={styles.stepBtn}>
                  <Text style={styles.stepBtnText}>−</Text>
                </Pressable>
                <Text style={styles.valueBadge}>
                  {Math.round(activeOverlay.fontSize)}
                </Text>
                <Pressable
                  onPress={() =>
                    onUpdateOverlay(activeOverlay.id, {
                      fontSize: Number(
                        clampNumber(
                          activeOverlay.fontSize + 2,
                          MIN_TEXT_FONT_SIZE,
                          MAX_TEXT_FONT_SIZE,
                        ).toFixed(1),
                      ),
                    })
                  }
                  style={styles.stepBtn}>
                  <Text style={styles.stepBtnText}>+</Text>
                </Pressable>

                <ScrollView
                  horizontal
                  keyboardShouldPersistTaps="handled"
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.controlsStrip}>
                  {QUICK_SIZES.map(opt => {
                    const active = Math.abs(activeOverlay.fontSize - opt.size) <= 1.5;
                    return (
                      <Pressable
                        key={opt.label}
                        onPress={() =>
                          onUpdateOverlay(activeOverlay.id, {
                            fontSize: opt.size,
                          })
                        }
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.inlineRow}>
                <Text style={styles.rowLabel}>Color</Text>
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
                        onPress={() =>
                          onUpdateOverlay(activeOverlay.id, { color: hex })
                        }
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

              <View style={styles.inlineRow}>
                <Text style={styles.rowLabel}>Bg</Text>
                <ScrollView
                  horizontal
                  keyboardShouldPersistTaps="handled"
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.controlsStrip}>
                  {TEXT_BACKGROUND_OPTIONS.map(bg => {
                    const active =
                      (activeOverlay.backgroundColor ?? null) === bg.key;
                    return (
                      <Pressable
                        key={bg.label}
                        onPress={() =>
                          onUpdateOverlay(activeOverlay.id, {
                            backgroundColor: bg.key,
                          })
                        }
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}>
                          {bg.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>
          ) : null}

          {subTab === 'timing' ? (
            <View style={styles.subSection}>
              <View style={styles.timingGrid}>
                <View style={styles.timingControlGroup}>
                  <Text style={styles.rowLabel}>Start</Text>
                  <Pressable
                    onPress={() =>
                      onUpdateOverlay(
                        activeOverlay.id,
                        updateOverlayTiming(
                          activeOverlay,
                          { startTimeSec: activeOverlay.startTimeSec - 0.5 },
                          totalDurationSec,
                        ),
                      )
                    }
                    style={styles.stepBtn}>
                    <Text style={styles.stepBtnText}>−0.5</Text>
                  </Pressable>
                  <Text style={styles.valueBadge}>
                    {activeOverlay.startTimeSec.toFixed(1)}s
                  </Text>
                  <Pressable
                    onPress={() =>
                      onUpdateOverlay(
                        activeOverlay.id,
                        updateOverlayTiming(
                          activeOverlay,
                          { startTimeSec: activeOverlay.startTimeSec + 0.5 },
                          totalDurationSec,
                        ),
                      )
                    }
                    style={styles.stepBtn}>
                    <Text style={styles.stepBtnText}>+0.5</Text>
                  </Pressable>
                </View>

                <View style={styles.timingControlGroup}>
                  <Text style={styles.rowLabel}>End</Text>
                  <Pressable
                    onPress={() =>
                      onUpdateOverlay(
                        activeOverlay.id,
                        updateOverlayTiming(
                          activeOverlay,
                          { endTimeSec: activeOverlay.endTimeSec - 0.5 },
                          totalDurationSec,
                        ),
                      )
                    }
                    style={styles.stepBtn}>
                    <Text style={styles.stepBtnText}>−0.5</Text>
                  </Pressable>
                  <Text style={styles.valueBadge}>
                    {activeOverlay.endTimeSec.toFixed(1)}s
                  </Text>
                  <Pressable
                    onPress={() =>
                      onUpdateOverlay(
                        activeOverlay.id,
                        updateOverlayTiming(
                          activeOverlay,
                          { endTimeSec: activeOverlay.endTimeSec + 0.5 },
                          totalDurationSec,
                        ),
                      )
                    }
                    style={styles.stepBtn}>
                    <Text style={styles.stepBtnText}>+0.5</Text>
                  </Pressable>
                </View>
              </View>

              <ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.controlsStrip}>
                <Pressable
                  onPress={() =>
                    onUpdateOverlay(
                      activeOverlay.id,
                      updateOverlayTiming(
                        activeOverlay,
                        {
                          durationSec:
                            activeOverlay.endTimeSec -
                            activeOverlay.startTimeSec +
                            1.0,
                        },
                        totalDurationSec,
                      ),
                    )
                  }
                  style={styles.chip}>
                  <Text style={styles.chipText}>+1s Duration</Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    onUpdateOverlay(activeOverlay.id, {
                      startTimeSec: Number(selectedSlotStartSec.toFixed(1)),
                      endTimeSec: Number(selectedSlotEndSec.toFixed(1)),
                    })
                  }
                  style={styles.chip}>
                  <Text style={styles.chipText}>
                    Match Slot ({selectedSlotStartSec.toFixed(1)}s–
                    {selectedSlotEndSec.toFixed(1)}s)
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    onUpdateOverlay(activeOverlay.id, {
                      startTimeSec: 0,
                      endTimeSec: Number(totalDurationSec.toFixed(1)),
                    })
                  }
                  style={styles.chip}>
                  <Text style={styles.chipText}>
                    Full Video (0s–{totalDurationSec.toFixed(1)}s)
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    maxHeight: 248,
  },
  scrollContainerCompact: {
    maxHeight: 204,
  },
  container: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
    gap: 8,
  },
  layerBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addTextBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  addTextBtnLabel: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  disabledBtn: {
    opacity: 0.45,
  },
  layerTabs: {
    gap: 6,
    paddingRight: 4,
  },
  layerChip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 4,
    maxWidth: 132,
  },
  layerChipActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.accent,
  },
  layerChipHidden: {
    opacity: 0.55,
  },
  layerChipTitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  layerChipTitleActive: {
    color: COLORS.textPrimary,
  },
  layerChipTime: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '600',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doneBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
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
    paddingVertical: 6,
  },
  resetBtnText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  emptyBox: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  inputActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  miniIconBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  miniIconBtnMuted: {
    borderColor: COLORS.warning,
  },
  miniIconText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  deleteIconBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.48)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  deleteIconText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '800',
  },
  subTabRow: {
    flexDirection: 'row',
    gap: 6,
  },
  subTabBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingVertical: 5,
    alignItems: 'center',
  },
  subTabBtnActive: {
    backgroundColor: COLORS.secondarySoft,
    borderColor: COLORS.secondaryAccent,
  },
  subTabLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  subTabLabelActive: {
    color: COLORS.textPrimary,
  },
  subSection: {
    gap: 7,
  },
  controlsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  chip: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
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
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    minWidth: 32,
  },
  stepBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stepBtnText: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  valueBadge: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    minWidth: 34,
    textAlign: 'center',
  },
  swatchList: {
    gap: 10,
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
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
  timingGrid: {
    gap: 6,
  },
  timingControlGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  pressed: {
    opacity: 0.78,
  },
});
