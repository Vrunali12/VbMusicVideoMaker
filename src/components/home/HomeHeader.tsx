import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/colors';

interface HomeHeaderProps {
  templateCount: number;
}

export function HomeHeader({ templateCount }: HomeHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View style={styles.iconBadge}>
          <Text style={styles.iconText}>▶</Text>
        </View>
        <View style={styles.titleBlock}>
          <Text style={styles.appName} numberOfLines={1}>
            VB Music Video Maker
          </Text>
          <Text style={styles.tagline} numberOfLines={1}>
            Photo &amp; Video Template Studio
          </Text>
        </View>
      </View>

      <View style={styles.countPill}>
        <Text style={styles.countText}>{templateCount} Templates</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
    marginLeft: 2,
  },
  titleBlock: {
    flex: 1,
  },
  appName: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  tagline: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  countPill: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  countText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
});
