import type { FC } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { Mascot } from '@/components/Mascot';
import { TransferLink } from '@/components/TransferLink';
import { NAME_MAX_LENGTH } from '@/lib/name';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  name: string;
  onChangeName: (name: string) => void;
  error: string | null;
  canSubmit: boolean;
  submitting: boolean;
  onSubmit: () => void;
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
  invited: boolean;
  onTransfer: (() => void) | null;
};

export const WelcomePresenter: FC<Props> = ({ name, onChangeName, error, canSubmit, submitting, onSubmit, onOpenTerms, onOpenPrivacy, invited, onTransfer }) => {
  const { colors } = useTheme();

  return (
    <FormScreen
      background={
        <Svg width="100%" height={300} viewBox="0 0 390 300" preserveAspectRatio="none">
          <Path d="M0 0H390V250C320 290 250 240 190 265C120 295 60 250 0 270Z" fill={colors.accentSoft} />
          <Circle cx={60} cy={70} r={4} fill="#F4B8C6" />
          <Circle cx={340} cy={110} r={3} fill="#F4B8C6" />
        </Svg>
      }
      footer={
        <View style={styles.footer}>
          <Text style={[styles.consent, { color: colors.textMuted }]}>
            <Text accessibilityRole="link" onPress={onOpenTerms} style={[styles.consentLink, { color: colors.accent }]}>
              利用規約
            </Text>
            と
            <Text accessibilityRole="link" onPress={onOpenPrivacy} style={[styles.consentLink, { color: colors.accent }]}>
              プライバシーポリシー
            </Text>
            に同意して進みます
          </Text>
          <Button label="次へ" onPress={onSubmit} disabled={!canSubmit} loading={submitting} />
          {onTransfer && <TransferLink onPress={onTransfer} />}
        </View>
      }>
      <View style={styles.hero}>
        <Mascot />
      </View>

      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.accent }]}>
          はじめまして
        </Text>
        <Text style={[styles.lead, { color: colors.text }]}>ゴクゴクは、ふたごの授乳を{'\n'}夫婦で記録するアプリです。</Text>
        <Text style={[styles.note, { color: colors.textMuted }]}>登録やログインはいりません</Text>
      </View>

      {invited && (
        <View accessibilityRole="summary" style={[styles.invited, { backgroundColor: colors.surface, borderColor: '#F4B8C6' }]}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.accent} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Rect x={3} y={5.5} width={18} height={13} rx={2.5} />
            <Path d="M4 7l8 6 8-6" />
          </Svg>
          <View style={styles.invitedText}>
            <Text style={[styles.invitedTitle, { color: colors.text }]}>招待を受け取りました</Text>
            <Text style={[styles.invitedNote, { color: colors.textMuted }]}>呼び名を入れると、参加の確認に進みます</Text>
          </View>
        </View>
      )}

      <View style={styles.field}>
        <Text nativeID="name-label" style={[styles.label, { color: colors.text }]}>
          あなたの呼び名
        </Text>
        <TextInput
          value={name}
          onChangeText={onChangeName}
          placeholder="例: ママ"
          placeholderTextColor={colors.textMuted}
          accessibilityLabelledBy="name-label"
          accessibilityLabel="あなたの呼び名"
          maxLength={NAME_MAX_LENGTH + 10} // 超えたことを知らせるため、少し多めに受け付ける
          returnKeyType="done"
          onSubmitEditing={onSubmit}
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.focus, color: colors.text }]}
        />
        <Text style={[styles.help, { color: error ? colors.accent : colors.textMuted }]} accessibilityLiveRegion="polite">
          {error ?? '記録した人として、家族に表示されます'}
        </Text>
      </View>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  hero: { height: 230, alignItems: 'center', justifyContent: 'center' },
  intro: { gap: 10, alignItems: 'center', paddingTop: 12 },
  title: { fontFamily: fonts.roundedBold, fontSize: 26 },
  lead: { fontSize: 15, lineHeight: 26, textAlign: 'center' },
  note: { fontSize: 13 },
  field: { gap: 8, marginTop: 28, paddingBottom: 16 },
  invited: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1 },
  invitedText: { flex: 1, gap: 2 },
  invitedTitle: { fontSize: 14, fontWeight: '700' },
  invitedNote: { fontSize: 12 },
  label: { fontSize: 14, fontWeight: '700' },
  input: { minHeight: sizes.button, borderRadius: sizes.radius.input, borderWidth: 2, paddingHorizontal: 16, fontSize: 18 },
  help: { fontSize: 12 },
  footer: { gap: 12 },
  consent: { fontSize: 12, lineHeight: 20, textAlign: 'center' },
  consentLink: { fontWeight: '700', textDecorationLine: 'underline' },
});
