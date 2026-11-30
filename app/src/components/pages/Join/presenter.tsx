import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { CodeInput } from '@/components/CodeInput';
import { FormScreen } from '@/components/FormScreen';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Invitation = { familyName: string; invitedBy: string | null; membersCount: number };

type Props = {
  code: string;
  length: number;
  onChangeCode: (text: string) => void;
  canPreview: boolean;
  previewing: boolean;
  onPreview: () => void;
  invitation: Invitation | null;
  joining: boolean;
  onJoin: () => void;
  error: string | null;
  onBack: () => void;
};

export const JoinPresenter: FC<Props> = (props) => (props.invitation ? <Confirm {...props} invitation={props.invitation} /> : <CodeForm {...props} />);

const CodeForm: FC<Props> = ({ code, length, onChangeCode, canPreview, previewing, onPreview, error, onBack }) => {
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

// 参加の確認(ui-brief.md 5.5)。家族名と、招待した人の呼び名を見せる
const Confirm: FC<Props & { invitation: Invitation }> = ({ invitation, joining, onJoin, error, onBack }) => {
  const { colors } = useTheme();
  const inviter = invitation.invitedBy ?? '家族の方';

  return (
    <FormScreen footer={<Button label="この家族に参加する" onPress={onJoin} loading={joining} />}>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
      </View>
      <View style={styles.intro}>
        <Svg width={88} height={88} viewBox="0 0 64 64">
          <Circle cx={32} cy={32} r={32} fill={colors.accentSoft} />
          <Rect x={16} y={22} width={32} height={22} rx={4} fill="#FFFFFF" stroke="#E07D95" strokeWidth={2.5} />
          <Path d="M17 24l15 11 15-11" fill="none" stroke="#E07D95" strokeWidth={2.5} strokeLinejoin="round" />
        </Svg>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {inviter}さんからの招待です
        </Text>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.cardLabel, { color: colors.textMuted }]}>参加する家族</Text>
        <Text style={[styles.familyName, { color: colors.text }]}>{invitation.familyName}</Text>
        <Text style={[styles.members, { color: colors.textMuted }]}>いま {invitation.membersCount}人が参加しています</Text>
      </View>
      <Text style={[styles.help, { color: error ? colors.accent : colors.textMuted }]} accessibilityLiveRegion="polite">
        {error ?? '参加すると、この家族の記録を見たり、付けたりできます'}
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
  card: { marginTop: 28, padding: 22, borderRadius: sizes.radius.card, borderWidth: 1, alignItems: 'center', gap: 6 },
  cardLabel: { fontSize: 13, fontWeight: '700' },
  familyName: { fontFamily: fonts.roundedBold, fontSize: 26, textAlign: 'center' },
  members: { fontSize: 13 },
});
