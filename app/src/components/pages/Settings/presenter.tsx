import type { FC, ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ChildRow } from './ChildRow';
import type { ChildRowView, MemberRowView } from './hooks';
import { LinkRow } from './LinkRow';
import { MemberRow } from './MemberRow';
import { SwitchRow } from './SwitchRow';

type Props = {
  familyName: string;
  childRows: ChildRowView[];
  canAddChild: boolean;
  onOpenChild: (id: string) => void;
  onAddChild: () => void;
  members: MemberRowView[];
  onInvite: () => void;
  onRemoveMember: (member: MemberRowView) => void;
  onLeave: (member: MemberRowView) => void;
  alone: boolean;
  removing: boolean;
  error: string | null;
  autoOpenEditor: boolean;
  onChangeAutoOpenEditor: (value: boolean) => void;
  myName: string;
  onEditName: () => void;
  onTransfer: () => void;
  onSignOutOthers: () => void;
  signingOutOthers: boolean;
  onDeleteAccount: () => void;
  deletingAccount: boolean;
  notice: string | null;
  accountError: string | null;
};

export const SettingsPresenter: FC<Props> = ({
  familyName,
  childRows,
  canAddChild,
  onOpenChild,
  onAddChild,
  members,
  onInvite,
  onRemoveMember,
  onLeave,
  alone,
  removing,
  error,
  autoOpenEditor,
  onChangeAutoOpenEditor,
  myName,
  onEditName,
  onTransfer,
  onSignOutOthers,
  signingOutOthers,
  onDeleteAccount,
  deletingAccount,
  notice,
  accountError,
}) => {
  const { colors } = useTheme();

  return (
    <Screen title="設定">
      <ScrollView contentContainerStyle={styles.content}>
        <Section title="子ども">
          {childRows.map((child) => (
            <ChildRow key={child.id} {...child} onPress={() => onOpenChild(child.id)} />
          ))}
        </Section>
        {canAddChild ? <Button label="子どもを追加" variant="secondary" onPress={onAddChild} /> : null}

        <Section title={familyName ? `家族(${familyName})` : '家族'}>
          {members.map((member) => (
            <MemberRow
              key={member.id}
              {...member}
              disabled={removing}
              onRemove={() => onRemoveMember(member)}
              onLeave={() => onLeave(member)}
            />
          ))}
        </Section>
        {error ? (
          <Text style={[styles.error, { color: colors.accent }]} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        {alone ? (
          <View style={[styles.notice, { backgroundColor: colors.notice }]}>
            <Text style={[styles.noticeText, { color: colors.onNotice }]}>
              家族があなただけのため、この端末をなくすと、記録を戻せません。パートナーを招待するか、機種変更の前に引き継ぎコードを出してください。
            </Text>
          </View>
        ) : null}
        <Button label="パートナーを招待" variant="secondary" onPress={onInvite} />

        <Section title="この端末">
          <SwitchRow
            label="押したら量の入力を開く"
            help="記録した直後に、量と種類の入力を開きます"
            value={autoOpenEditor}
            onChange={onChangeAutoOpenEditor}
          />
        </Section>

        <Section title="アカウント">
          <LinkRow label="呼び名" value={myName} chevron onPress={onEditName} />
          <LinkRow label="機種変更の引き継ぎ" chevron onPress={onTransfer} />
          <LinkRow label="ほかの端末をログアウト" loading={signingOutOthers} onPress={onSignOutOthers} />
          <LinkRow label="アカウントを削除" danger loading={deletingAccount} onPress={onDeleteAccount} />
        </Section>
        {notice || accountError ? (
          <Text style={[styles.error, { color: accountError ? colors.accent : colors.textMuted }]} accessibilityLiveRegion="polite">
            {accountError ?? notice}
          </Text>
        ) : null}
      </ScrollView>
    </Screen>
  );
};

// 見出しと、白い面にまとめた行
const Section: FC<{ title: string; children: ReactNode }> = ({ title, children }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.textMuted }]}>
        {title}
      </Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>
    </View>
  );
};

export const SettingsLoading: FC = () => {
  const { colors } = useTheme();

  return (
    <Screen title="設定">
      <ActivityIndicator color={colors.accent} style={styles.loading} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: { gap: 16, paddingBottom: 32 },
  section: { gap: 8 },
  sectionTitle: { fontFamily: fonts.roundedBold, fontSize: 15, paddingHorizontal: 4 },
  card: { borderRadius: sizes.radius.card, borderWidth: 1, overflow: 'hidden', paddingVertical: 4 },
  error: { fontSize: 13, lineHeight: 20 },
  notice: { borderRadius: sizes.radius.input, padding: 14 },
  noticeText: { fontSize: 13, lineHeight: 20 },
  loading: { marginTop: 48 },
});
