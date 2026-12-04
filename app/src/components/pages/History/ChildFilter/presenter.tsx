import type { FC } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { ChildFilterView } from '../hooks';

export type ChildFilterProps = {
  filters: ChildFilterView[];
  selected: string | null;
  onSelect: (childId: string | null) => void;
};

export const ChildFilterPresenter: FC<ChildFilterProps> = ({ filters, selected, onSelect }) => {
  const { colors, childColors } = useTheme();

  return (
    // 子どもが多くても1行に収まらないときは、横にスクロールする
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}
      accessibilityRole="radiogroup"
      accessibilityLabel="子どもで絞り込む">
      {filters.map((filter) => {
        const active = filter.id === selected;
        return (
          <Pressable
            key={filter.id ?? 'all'}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(filter.id)}
            style={[styles.chip, active ? { backgroundColor: colors.text, borderColor: colors.text } : { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {filter.color ? <View style={[styles.dot, { backgroundColor: childColors[filter.color].fill }]} /> : null}
            <Text style={[styles.label, { color: active ? colors.background : colors.text }]}>{filter.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginBottom: 4 },
  row: { gap: 8 },
  chip: { minHeight: sizes.minTouch, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  label: { fontSize: 14, fontWeight: '700' },
});
