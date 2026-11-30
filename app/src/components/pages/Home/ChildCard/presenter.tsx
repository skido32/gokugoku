import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { ChildView } from '../hooks';

export type ChildCardProps = { child: ChildView; size: 'large' | 'medium' | 'compact' };

export const ChildCardPresenter: FC<ChildCardProps> = ({ child, size }) => {
  const { colors, childColors } = useTheme();
  const color = childColors[child.color];
  const label = child.elapsed
    ? `${child.name}、前回は${child.elapsed}、${child.lastTime}、${child.lastDetail}`
    : `${child.name}、記録なし`;

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[styles.card, size === 'compact' && styles.compactCard, { backgroundColor: colors.surface, borderColor: color.fill }]}>
      <View style={styles.nameRow}>
        <View style={[styles.dot, { backgroundColor: color.fill }]} />
        <Text numberOfLines={1} maxFontSizeMultiplier={1.6} style={[styles.name, { color: colors.text }]}>
          {child.name}
        </Text>
      </View>
      {child.elapsed ? (
        <>
          <Text maxFontSizeMultiplier={1.4} style={[styles.elapsed, styles[`${size}Elapsed`], { color: colors.text }]}>
            {child.elapsed}
          </Text>
          <Text style={[styles.detail, { color: colors.textMuted }]}>
            {child.lastTime}・{child.lastDetail}
          </Text>
        </>
      ) : (
        <Text maxFontSizeMultiplier={1.4} style={[styles.elapsed, styles[`${size}Elapsed`], { color: colors.textMuted }]}>
          記録なし
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { flex: 1, gap: 4, padding: 16, borderRadius: sizes.radius.card, borderWidth: 2 },
  compactCard: { paddingVertical: 10, borderRadius: 18 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  name: { flexShrink: 1, fontSize: 16, fontWeight: '700' },
  elapsed: { fontFamily: fonts.roundedBold },
  largeElapsed: { fontSize: 40, marginTop: 4 },
  mediumElapsed: { fontSize: 26, marginTop: 2 },
  compactElapsed: { fontSize: 20 },
  detail: { fontSize: 13 },
});
