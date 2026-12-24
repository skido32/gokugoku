import type { FC } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';
import { appear, disappear } from '@/lib/motion';

export type IdleNoticeProps = { since: string }; // since: 最後に取り込めた時刻(「23:45」)

export const IdleNoticePresenter: FC<IdleNoticeProps> = ({ since }) => {
  const { colors } = useTheme();

  return (
    <Animated.View entering={appear} exiting={disappear} accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: colors.notice }]}>
      <Text style={[styles.title, { color: colors.onNotice }]}>{since} から、更新を止めています</Text>
      <Text style={[styles.body, { color: colors.onNotice }]}>パートナーの記録は、画面に触ると読み込みます</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  notice: { padding: 12, borderRadius: 16, marginBottom: 12, gap: 2 },
  title: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 13 },
});
