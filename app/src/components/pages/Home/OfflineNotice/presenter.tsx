import type { FC } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';
import { appear, disappear } from '@/lib/motion';

export type OfflineNoticeProps = { pending: boolean }; // pending: 未送信の記録がある

export const OfflineNoticePresenter: FC<OfflineNoticeProps> = ({ pending }) => {
  const { colors } = useTheme();

  return (
    <Animated.View
      entering={appear}
      exiting={disappear}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.notice, { backgroundColor: colors.notice }]}>
      <Text style={[styles.title, { color: colors.onNotice }]}>電波が届きにくいようです。</Text>
      <Text style={[styles.body, { color: colors.onNotice }]}>{pending ? 'つながったら、自動で送ります。' : '表示が古い場合があります。'}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  notice: { padding: 12, borderRadius: 16, marginBottom: 12, gap: 2 },
  title: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 13 },
});
