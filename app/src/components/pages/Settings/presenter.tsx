import type { FC } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ChildRow } from './ChildRow';
import type { ChildRowView, MemberRowView } from './hooks';
import { LinkRow } from './LinkRow';
import { MemberRow } from './MemberRow';
import { Section } from './Section';
import { SwitchRow } from './SwitchRow';

type Props = {
  familyName: string;
  onEditFamilyName: () => void;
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
  nightScheme: boolean;
  onChangeNightScheme: (value: boolean) => void;
  myName: string;
  onEditName: () => void;
  onTransfer: () => void;
  onDeleteAccount: () => void;
  deletingAccount: boolean;
  accountError: string | null;
  onOpenSupport: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  appVersion: string | null;
};

export const SettingsPresenter: FC<Props> = ({
  familyName,
  onEditFamilyName,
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
  nightScheme,
  onChangeNightScheme,
  myName,
  onEditName,
  onTransfer,
  onDeleteAccount,
  deletingAccount,
  accountError,
  onOpenSupport,
  onOpenPrivacy,
  onOpenTerms,
  appVersion,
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

        <Section title="家族">
          <LinkRow label="家族の名前" value={familyName} chevron onPress={onEditFamilyName} />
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
          <SwitchRow
            label="夜は暗い配色にする"
            help="19時〜6時は、端末の設定によらず、目にやさしい暗い配色にします"
            value={nightScheme}
            onChange={onChangeNightScheme}
          />
        </Section>

        <Section title="アカウント">
          <LinkRow label="呼び名" value={myName} chevron onPress={onEditName} />
          <LinkRow label="機種変更の引き継ぎ" chevron onPress={onTransfer} />
          <LinkRow label="アカウントを削除" danger loading={deletingAccount} onPress={onDeleteAccount} />
        </Section>
        {accountError ? (
          <Text style={[styles.error, { color: colors.accent }]} accessibilityLiveRegion="polite">
            {accountError}
          </Text>
        ) : null}

        <Section title="このアプリについて">
          <LinkRow label="サポート・お問い合わせ" chevron onPress={onOpenSupport} />
          <LinkRow label="プライバシーポリシー" chevron onPress={onOpenPrivacy} />
          <LinkRow label="利用規約" chevron onPress={onOpenTerms} />
        </Section>
        {appVersion ? <Text style={[styles.version, { color: colors.textMuted }]}>ゴクゴク {appVersion}</Text> : null}
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: { gap: 16, paddingBottom: 32 },
  error: { fontSize: 13, lineHeight: 20 },
  notice: { borderRadius: sizes.radius.input, padding: 14 },
  noticeText: { fontSize: 13, lineHeight: 20 },
  version: { fontSize: 12, textAlign: 'center' },
});
