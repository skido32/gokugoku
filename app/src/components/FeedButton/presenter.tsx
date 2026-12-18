import type { FC, ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import type { AnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { fonts, sizes } from '@/constants/theme';
import { AnimatedPressable } from '@/lib/motion';

import { Bottle } from './Bottle';

export type FeedButtonProps = {
  label: string; // 「授乳」「ふたりに授乳」、2人のときは子どもの名前
  suffix?: string; // 名前の後ろに小さく添える(「に授乳」)
  accessibilityLabel: string; // 「あおに授乳を記録」
  fill: string;
  onFill: string;
  height: number;
  stacked?: boolean; // アイコンを上、文字を下に置く(大きいボタン)
  icon?: ReactNode; // 既定は哺乳瓶
  cooling: boolean; // 押した直後(押せない)
  onPress: () => void;
  pressStyle: AnimatedStyle<ViewStyle>; // 押している間の縮み(hooks.ts)
  onPressIn: () => void;
  onPressOut: () => void;
};

export const FeedButtonPresenter: FC<FeedButtonProps> = ({
  label,
  suffix,
  accessibilityLabel,
  fill,
  onFill,
  height,
  stacked = false,
  icon,
  cooling,
  onPress,
  pressStyle,
  onPressIn,
  onPressOut,
}) => (
  <AnimatedPressable
    accessibilityRole="button"
    accessibilityLabel={cooling ? `${accessibilityLabel}(記録しました)` : accessibilityLabel}
    accessibilityState={{ disabled: cooling }}
    disabled={cooling}
    onPress={onPress}
    onPressIn={onPressIn}
    onPressOut={onPressOut}
    style={[styles.button, { minHeight: height, backgroundColor: fill, opacity: cooling ? 0.75 : 1 }, pressStyle]}>
    <View style={[styles.content, stacked && styles.stacked]}>
      {cooling ? (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={onFill} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : (
        (icon ?? <Bottle color={onFill} size={stacked ? 26 : 22} />)
      )}
      <Text maxFontSizeMultiplier={1.6} style={[styles.label, stacked && styles.stackedLabel, { color: onFill }]}>
        {cooling ? '記録しました' : label}
        {!cooling && suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </Text>
    </View>
  </AnimatedPressable>
);

const styles = StyleSheet.create({
  button: { flex: 1, borderRadius: sizes.radius.button, alignItems: 'center', justifyContent: 'center', padding: 8 },
  content: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  stacked: { flexDirection: 'column', gap: 2 },
  label: { fontFamily: fonts.roundedBold, fontSize: 18, textAlign: 'center' },
  stackedLabel: { fontSize: 22 },
  suffix: { fontFamily: fonts.roundedMedium, fontSize: 14 },
});
