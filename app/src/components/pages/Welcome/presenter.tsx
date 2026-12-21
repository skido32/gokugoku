import type { FC } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { Mascot } from '@/components/Mascot';
import { NAME_MAX_LENGTH } from '@/lib/name';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  name: string;
  onChangeName: (name: string) => void;
  suggestions: string[];
  error: string | null;
  canSubmit: boolean;
  submitting: boolean;
  onSubmit: () => void;
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
};

export const WelcomePresenter: FC<Props> = ({ name, onChangeName, suggestions, error, canSubmit, submitting, onSubmit, onOpenTerms, onOpenPrivacy }) => {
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
            「次へ」を押すと、
            <Text accessibilityRole="link" onPress={onOpenTerms} style={[styles.consentLink, { color: colors.accent }]}>
              利用規約
            </Text>
            と
            <Text accessibilityRole="link" onPress={onOpenPrivacy} style={[styles.consentLink, { color: colors.accent }]}>
              プライバシーポリシー
            </Text>
            に同意したことになります
          </Text>
          <Button label="次へ" onPress={onSubmit} disabled={!canSubmit} loading={submitting} />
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
          {error ?? `記録した人として、家族に表示されます(${NAME_MAX_LENGTH}文字まで)`}
        </Text>
        <View style={styles.chips}>
          {suggestions.map((suggestion) => {
            const selected = suggestion === name.trim();
            return (
              <Pressable
                key={suggestion}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onChangeName(suggestion)}
                style={[
                  styles.chip,
                  selected
                    ? { backgroundColor: colors.accent }
                    : { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
                ]}>
                <Text style={[styles.chipLabel, { color: selected ? colors.onAccent : colors.text }, selected && styles.bold]}>
                  {suggestion}
                </Text>
              </Pressable>
            );
          })}
        </View>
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
  label: { fontSize: 14, fontWeight: '700' },
  input: { minHeight: sizes.button, borderRadius: sizes.radius.input, borderWidth: 2, paddingHorizontal: 16, fontSize: 18 },
  help: { fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: sizes.minTouch, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center' },
  chipLabel: { fontSize: 14 },
  bold: { fontWeight: '700' },
  footer: { gap: 12 },
  consent: { fontSize: 12, lineHeight: 20, textAlign: 'center' },
  consentLink: { fontWeight: '700', textDecorationLine: 'underline' },
});
