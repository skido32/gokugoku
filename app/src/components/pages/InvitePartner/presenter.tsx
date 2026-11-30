import type { FC } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { Mascot } from '@/components/Mascot';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  familyName: string;
  code: string | null; // 区切り済み(ABCD-EFGH)
  expiry: string | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onShare: () => void;
  onFinish: () => void;
};

export const InvitePartnerPresenter: FC<Props> = ({ familyName, code, expiry, loading, error, onRetry, onShare, onFinish }) => {
  const { colors } = useTheme();

  return (
    <FormScreen
      background={
        <Svg width="100%" height={260} viewBox="0 0 390 260" preserveAspectRatio="none">
          <Path d="M0 0H390V210C320 246 250 200 190 222C120 248 60 206 0 226Z" fill={colors.accentSoft} />
        </Svg>
      }
      footer={<Button label="はじめる" onPress={onFinish} />}>
      <View style={styles.hero}>
        <Mascot />
      </View>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {familyName ? `「${familyName}」ができました` : '家族ができました'}
        </Text>
        <Text style={[styles.lead, { color: colors.textMuted }]}>
          パートナーに招待コードを送ると、{'\n'}同じ記録を、ふたりで見られます。
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardLabel, { color: colors.textMuted }]}>招待コード</Text>
        {code ? (
          <>
            <Text
              selectable
              accessibilityLabel={`招待コード ${code.split('').join(' ')}`}
              style={[styles.code, { color: colors.text }]}>
              {code}
            </Text>
            <Text style={[styles.expiry, { color: colors.textMuted }]}>{expiry}まで有効・1回だけ使えます</Text>
            <View style={styles.share}>
              <Button label="パートナーに送る" onPress={onShare} variant="secondary" />
            </View>
          </>
        ) : loading ? (
          <ActivityIndicator color={colors.accent} style={styles.loading} />
        ) : (
          <>
            <Text style={[styles.error, { color: colors.accent }]} accessibilityLiveRegion="polite">
              {error}
            </Text>
            <View style={styles.share}>
              <Button label="もう一度" onPress={onRetry} variant="secondary" />
            </View>
          </>
        )}
      </View>

      <Text style={[styles.later, { color: colors.textMuted }]}>あとで「設定 → 招待」からも送れます</Text>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  hero: { height: 190, alignItems: 'center', justifyContent: 'center', paddingTop: 24 },
  intro: { gap: 8, alignItems: 'center', marginTop: 16 },
  title: { fontFamily: fonts.roundedBold, fontSize: 22, lineHeight: 32, textAlign: 'center' },
  lead: { fontSize: 14, lineHeight: 24, textAlign: 'center' },
  card: { marginTop: 28, padding: 20, borderRadius: sizes.radius.card, borderWidth: 1, alignItems: 'center', gap: 6 },
  cardLabel: { fontSize: 13, fontWeight: '700' },
  code: { fontFamily: fonts.roundedBold, fontSize: 34, letterSpacing: 4 },
  expiry: { fontSize: 12 },
  share: { alignSelf: 'stretch', marginTop: 12 },
  loading: { marginVertical: 24 },
  error: { fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 8 },
  later: { fontSize: 12, textAlign: 'center', marginTop: 16, marginBottom: 16 },
});
