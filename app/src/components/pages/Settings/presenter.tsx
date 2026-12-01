import type { FC, ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ChildRow } from './ChildRow';
import type { ChildRowView, MemberRowView } from './hooks';
import { MemberRow } from './MemberRow';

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
  removing: boolean;
  error: string | null;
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
  removing,
  error,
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
        <Button label="パートナーを招待" variant="secondary" onPress={onInvite} />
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
  loading: { marginTop: 48 },
});
