import type { FC } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { sizes } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { FeedingKind } from "@/lib/api";
import { FEEDING_KINDS, KIND_LABELS } from "@/lib/feeding";

export type KindSegmentProps = {
  value: FeedingKind | null;
  onChange: (kind: FeedingKind) => void;
  accessibilityLabel: string;
  compact?: boolean; // 帯の中など、狭い場所では低くする
  disabled?: boolean;
  maxFontSizeMultiplier?: number;
};

export const KindSegmentPresenter: FC<KindSegmentProps> = ({
  value,
  onChange,
  accessibilityLabel,
  compact = false,
  disabled = false,
  maxFontSizeMultiplier,
}) => {
  const { colors } = useTheme();

  return (
    <View
      style={styles.row}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
    >
      {FEEDING_KINDS.map((kind) => {
        const selected = kind === value;
        return (
          <Pressable
            key={kind}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            // 選んでいる種類を押しても、何もしない(同じ値で直しを送らない)
            onPress={() => !selected && onChange(kind)}
            style={[
              styles.kind,
              compact ? styles.compact : styles.regular,
              selected
                ? { backgroundColor: colors.accent, borderColor: colors.accent }
                : {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
              disabled && !selected && styles.waiting,
            ]}
          >
            <Text
              maxFontSizeMultiplier={maxFontSizeMultiplier}
              style={[
                styles.label,
                compact ? styles.compactLabel : styles.regularLabel,
                { color: selected ? colors.onAccent : colors.text },
              ]}
            >
              {KIND_LABELS[kind]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8 },
  kind: {
    flex: 1,
    borderRadius: sizes.radius.chip,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  regular: { minHeight: sizes.button },
  compact: { minHeight: sizes.minTouch },
  label: { fontWeight: "700" },
  regularLabel: { fontSize: 16 },
  compactLabel: { fontSize: 15 },
  waiting: { opacity: 0.5 },
});
