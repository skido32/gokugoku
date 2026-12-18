import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ChildFace } from '@/components/ChildFace';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { swapIn } from '@/lib/motion';
import { elapsedParts } from '@/lib/time';

import type { ChildView } from '../hooks';

export type ChildCardProps = { child: ChildView; size: 'large' | 'medium' | 'compact' };

const NUMBER_SIZE = { large: 52, medium: 42, compact: 26 } as const;
const UNIT_SIZE = { large: 17, medium: 15, compact: 13 } as const;

export const ChildCardPresenter: FC<ChildCardProps> = ({ child, size }) => {
  const { colors } = useTheme();
  const compact = size === 'compact';
  const label = child.elapsed
    ? `${child.name}、前回は${child.elapsed}、${child.lastTime}、${child.lastDetail}`
    : `${child.name}、記録なし`;

  const name = (
    <Text numberOfLines={1} maxFontSizeMultiplier={1.6} style={[styles.name, !compact && styles.boxName, { color: colors.text }]}>
      {child.name}
    </Text>
  );
  // 前回の記録が変わったら(押した・パートナーが記録した)、新しい表示を浮かび上がらせる。
  // 「3分前」→「4分前」のような、時間がたっただけの変化では動かさない
  const elapsed = child.elapsed ? (
    <Animated.View key={child.lastKey} entering={swapIn}>
      <Text maxFontSizeMultiplier={1.4} style={[styles.elapsed, { color: colors.text }]}>
        {elapsedParts(child.elapsed).map((part, index) => (
          <Text
            key={index}
            style={part.number ? { fontSize: NUMBER_SIZE[size] } : { fontSize: UNIT_SIZE[size], fontFamily: fonts.roundedMedium }}>
            {part.text}
          </Text>
        ))}
      </Text>
      <Text numberOfLines={1} style={[styles.detail, { color: colors.textMuted }]}>
        {child.lastTime} {child.lastDetail}
      </Text>
    </Animated.View>
  ) : (
    <View>
      <Text maxFontSizeMultiplier={1.4} style={[styles.elapsed, styles.none, { color: colors.text }]}>
        記録なし
      </Text>
      <Text style={[styles.detail, { color: colors.textMuted }]}>まだ記録がありません</Text>
    </View>
  );

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[styles.card, compact ? styles.compactCard : styles.boxCard, { backgroundColor: colors.surface }]}>
      {compact ? (
        <>
          <ChildFace color={child.color} size={44} />
          <View style={styles.compactBody}>
            {name}
            {elapsed}
          </View>
        </>
      ) : (
        <>
          <View style={styles.header}>
            <ChildFace color={child.color} size={40} />
            {name}
          </View>
          <Text style={[styles.since, { color: colors.textMuted }]}>前回から</Text>
          {elapsed}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: sizes.radius.card },
  boxCard: { flex: 1, padding: 16, paddingTop: 14 },
  compactCard: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingLeft: 14 },
  compactBody: { flex: 1, minWidth: 0 },
  name: { flexShrink: 1, fontSize: 15, fontWeight: '700' },
  boxName: { fontSize: 17 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  since: { fontSize: 12, marginTop: 8 },
  elapsed: { fontFamily: fonts.roundedBold },
  none: { fontSize: 20 },
  detail: { fontSize: 13 },
});
