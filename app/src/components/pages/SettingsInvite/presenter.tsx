import type { FC } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  code: string | null; // 区切り済み(ABCD-EFGH)
  expiry: string | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onShare: () => void;
  onBack: () => void;
};

export const SettingsInvitePresenter: FC<Props> = ({ code, expiry, loading, error, onRetry, onShare, onBack }) => {
  const { colors } = useTheme();

  return (
    <FormScreen footer={code ? <Button label="パートナーに送る" onPress={onShare} /> : undefined}>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
      </View>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          パートナーを招待
        </Text>
        <Text style={[styles.lead, { color: colors.textMuted }]}>
          このコードを送ると、同じ家族に参加して、{'\n'}記録をいっしょに見られます。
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
          </>
        ) : loading ? (
          <ActivityIndicator color={colors.accent} style={styles.loading} />
        ) : (
          <>
            <Text style={[styles.error, { color: colors.accent }]} accessibilityLiveRegion="polite">
              {error}
            </Text>
            <View style={styles.retry}>
              <Button label="もう一度" onPress={onRetry} variant="secondary" />
            </View>
          </>
        )}
      </View>

      <Text style={[styles.note, { color: colors.textMuted }]}>
        この画面を開くたびに、新しいコードになります。{'\n'}前に送ったコードは使えなくなります。
      </Text>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  header: { height: 64, justifyContent: 'center' },
  intro: { gap: 8, alignItems: 'center', marginTop: 8 },
  title: { fontFamily: fonts.roundedBold, fontSize: 22, textAlign: 'center' },
  lead: { fontSize: 14, lineHeight: 24, textAlign: 'center' },
  card: { marginTop: 28, padding: 20, borderRadius: sizes.radius.card, borderWidth: 1, alignItems: 'center', gap: 6 },
  cardLabel: { fontSize: 13, fontWeight: '700' },
  code: { fontFamily: fonts.roundedBold, fontSize: 34, letterSpacing: 4 },
  expiry: { fontSize: 12 },
  loading: { marginVertical: 24 },
  error: { fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 8 },
  retry: { alignSelf: 'stretch', marginTop: 12 },
  note: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 16 },
});
