import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { CodeInput } from '@/components/CodeInput';
import { FormScreen } from '@/components/FormScreen';
import { fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type CodeFormProps = {
  code: string;
  length: number;
  onChangeCode: (text: string) => void;
  canPreview: boolean;
  previewing: boolean;
  onPreview: () => void;
  error: string | null;
  onBack: () => void;
};

export const CodeFormPresenter: FC<CodeFormProps> = ({ code, length, onChangeCode, canPreview, previewing, onPreview, error, onBack }) => {
  const { colors } = useTheme();

  return (
    <FormScreen footer={<Button label="次へ" onPress={onPreview} disabled={!canPreview} loading={previewing} />}>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
      </View>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          招待コードを入れてください
        </Text>
        <Text style={[styles.lead, { color: colors.textMuted }]}>
          パートナーから届いた、8文字のコードです。{'\n'}家族をつくった人の画面にも出ています。
        </Text>
      </View>
      <View style={styles.code}>
        <CodeInput value={code} length={length} onChangeText={onChangeCode} accessibilityLabel="招待コード" autoFocus={code === ''} />
      </View>
      <Text style={[styles.help, { color: error ? colors.accent : colors.textMuted }]} accessibilityLiveRegion="polite">
        {error ?? '小文字やハイフンは、そのまま入れても大丈夫です'}
      </Text>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  header: { height: 64, justifyContent: 'center' },
  intro: { gap: 10, alignItems: 'center', marginTop: 18 },
  title: { fontFamily: fonts.roundedBold, fontSize: 22, lineHeight: 32, textAlign: 'center' },
  lead: { fontSize: 14, lineHeight: 24, textAlign: 'center' },
  code: { marginTop: 32 },
  help: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 14 },
});
