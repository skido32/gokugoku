import type { FC } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  code: string | null; // 区切り済み(ABCD-EFGH-JKLM)
  expiry: string | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onBack: () => void;
};

export const SettingsTransferPresenter: FC<Props> = ({ code, expiry, loading, error, onRetry, onBack }) => {
  const { colors } = useTheme();

  return (
    <FormScreen>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
      </View>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          機種変更の引き継ぎ
        </Text>
        <Text style={[styles.lead, { color: colors.textMuted }]}>
          新しいスマホでアプリを開き、{'\n'}「機種変更で引き継ぐ方はこちら」から{'\n'}このコードを入れてください。
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardLabel, { color: colors.textMuted }]}>引き継ぎコード</Text>
        {code ? (
          <>
            <Text
              selectable
              adjustsFontSizeToFit
              numberOfLines={1}
              accessibilityLabel={`引き継ぎコード ${code.split('').join(' ')}`}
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

      <View style={[styles.notice, { backgroundColor: colors.notice }]}>
        <Text style={[styles.noticeText, { color: colors.onNotice }]}>
          引き継ぐと、このスマホでは使えなくなります。コードは、ほかの人に見せないでください。
        </Text>
      </View>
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
  code: { fontFamily: fonts.roundedBold, fontSize: 30, letterSpacing: 2 },
  expiry: { fontSize: 12 },
  loading: { marginVertical: 24 },
  error: { fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 8 },
  retry: { alignSelf: 'stretch', marginTop: 12 },
  notice: { marginTop: 16, borderRadius: sizes.radius.input, padding: 14 },
  noticeText: { fontSize: 13, lineHeight: 20 },
});
