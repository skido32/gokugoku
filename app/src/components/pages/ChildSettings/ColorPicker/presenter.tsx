import type { FC } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { CHILD_COLORS, type ChildColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { COLOR_LABELS } from '@/lib/child';

export type ColorPickerProps = {
  value: ChildColor;
  usedColors: string[];
  onChange: (color: ChildColor) => void;
};

export const ColorPickerPresenter: FC<ColorPickerProps> = ({ value, usedColors, onChange }) => {
  const { colors, childColors } = useTheme();

  return (
    <View style={styles.colors} accessibilityRole="radiogroup">
      {CHILD_COLORS.map((option) => {
        const used = usedColors.includes(option);
        const selected = option === value;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={used ? `${COLOR_LABELS[option]}(ほかの子が使っています)` : COLOR_LABELS[option]}
            accessibilityState={{ selected, disabled: used }}
            disabled={used}
            onPress={() => onChange(option)}
            style={[styles.swatchTouch, selected && { borderColor: colors.text }]}>
            <View style={[styles.swatch, { backgroundColor: childColors[option].fill }, used && styles.used]}>
              {selected ? (
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    stroke={childColors[option].onFill}
                    strokeWidth={2.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

const SWATCH = 40;

const styles = StyleSheet.create({
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatchTouch: {
    width: SWATCH + 10,
    height: SWATCH + 10,
    borderRadius: (SWATCH + 10) / 2,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2, alignItems: 'center', justifyContent: 'center' },
  used: { opacity: 0.25 },
});
