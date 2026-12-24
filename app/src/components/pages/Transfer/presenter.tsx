import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { CodeInput } from '@/components/CodeInput';
import { FormScreen } from '@/components/FormScreen';
import { fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  code: string;
  length: number;
  onChangeCode: (text: string) => void;
  error: string | null;
  canSubmit: boolean;
  submitting: boolean;
  onSubmit: () => void;
  onBack: () => void;
};

export const TransferPresenter: FC<Props> = ({ code, length, onChangeCode, error, canSubmit, submitting, onSubmit, onBack }) => {
  const { colors } = useTheme();

  return (
    <FormScreen footer={<Button label="引き継ぐ" onPress={onSubmit} disabled={!canSubmit} loading={submitting} />}>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
      </View>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          引き継ぎコードを入れてください
        </Text>
        <Text style={[styles.lead, { color: colors.textMuted }]}>
          前のスマホの「設定 → 機種変更の引き継ぎ」で{'\n'}表示された、12文字のコードです(24時間有効)。
        </Text>
      </View>
      <View style={styles.code}>
        <CodeInput value={code} length={length} onChangeText={onChangeCode} accessibilityLabel="引き継ぎコード" autoFocus />
      </View>
      <Text style={[styles.help, { color: error ? colors.accent : colors.textMuted }]} accessibilityLiveRegion="polite">
        {error ?? '引き継ぐと、前のスマホでは使えなくなります'}
      </Text>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  header: { height: 64, justifyContent: 'center' },
  intro: { gap: 8, alignItems: 'center', marginTop: 18 },
  title: { fontFamily: fonts.roundedBold, fontSize: 22, textAlign: 'center' },
  lead: { fontSize: 14, lineHeight: 24, textAlign: 'center' },
  code: { marginTop: 32 },
  help: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 12 },
});
