import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { fonts, sizes } from '@/constants/theme';

export type FeedButtonProps = {
  label: string; // 「授乳」「ふたりに授乳」
  accessibilityLabel: string; // 「あおに授乳を記録」
  fill: string;
  onFill: string;
  height: number;
  cooling: boolean; // 押した直後(押せない)
  onPress: () => void;
};

export const FeedButtonPresenter: FC<FeedButtonProps> = ({ label, accessibilityLabel, fill, onFill, height, cooling, onPress }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={cooling ? `${accessibilityLabel}(記録しました)` : accessibilityLabel}
    accessibilityState={{ disabled: cooling }}
    disabled={cooling}
    onPress={onPress}
    style={({ pressed }) => [
      styles.button,
      { minHeight: height, backgroundColor: fill, opacity: cooling ? 0.75 : 1 },
      pressed && styles.pressed,
    ]}>
    <View style={styles.content}>
      {cooling ? (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={onFill} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path d="M9 3h6M10 3v3l-2 3v11a1.5 1.5 0 0 0 1.5 1.5h5A1.5 1.5 0 0 0 16 20V9l-2-3V3" stroke={onFill} strokeWidth={1.9} strokeLinejoin="round" />
          <Path d="M8 13h8" stroke={onFill} strokeWidth={1.9} />
        </Svg>
      )}
      <Text maxFontSizeMultiplier={1.6} style={[styles.label, { color: onFill }]}>
        {cooling ? '記録しました' : label}
      </Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  button: { flex: 1, borderRadius: sizes.radius.button, alignItems: 'center', justifyContent: 'center', padding: 8 },
  pressed: { transform: [{ scale: 0.97 }] },
  content: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' },
  label: { fontFamily: fonts.roundedBold, fontSize: 20 },
});
