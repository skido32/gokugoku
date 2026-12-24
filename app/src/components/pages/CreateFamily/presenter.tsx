import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BackButton } from '@/components/BackButton';
import { ChildFace } from '@/components/ChildFace';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { KindSegment } from '@/components/KindSegment';
import { TextField } from '@/components/TextField';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FeedingKind } from '@/lib/api';
import { MAX_CHILDREN } from '@/lib/child';
import { CHILD_NAME_MAX_LENGTH, FAMILY_NAME_MAX_LENGTH } from '@/lib/name';

import type { ChildDraft } from './hooks';

type Props = {
  familyName: string;
  onChangeFamilyName: (text: string) => void;
  familyNameError: string | null;
  childFields: ChildDraft[];
  onChangeChildName: (key: number, name: string) => void;
  onChangeChildKind: (key: number, kind: FeedingKind) => void;
  canAddChild: boolean;
  onAddChild: () => void;
  canRemoveChild: boolean;
  onRemoveChild: (key: number) => void;
  error: string | null;
  canSubmit: boolean;
  submitting: boolean;
  onSubmit: () => void;
  onBack: () => void;
};

const CHILD_PLACEHOLDERS = ['例: あお', '例: もも', '例: そら', '例: はな'];

export const CreateFamilyPresenter: FC<Props> = ({
  familyName,
  onChangeFamilyName,
  familyNameError,
  childFields,
  onChangeChildName,
  onChangeChildKind,
  canAddChild,
  onAddChild,
  canRemoveChild,
  onRemoveChild,
  error,
  canSubmit,
  submitting,
  onSubmit,
  onBack,
}) => {
  const { colors } = useTheme();

  return (
    <FormScreen footer={<Button label="家族をつくる" onPress={onSubmit} disabled={!canSubmit} loading={submitting} />}>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        家族と子どもを{'\n'}登録しましょう
      </Text>

      <View style={styles.section}>
        <TextField
          label="家族の名前"
          value={familyName}
          onChangeText={onChangeFamilyName}
          placeholder="例: 山田家"
          help={`パートナーを招待するときに表示されます(${FAMILY_NAME_MAX_LENGTH}文字まで)`}
          error={familyNameError}
          maxLength={FAMILY_NAME_MAX_LENGTH}
        />
      </View>

      <View style={styles.section}>
        <View style={styles.heading}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            子ども<Text style={[styles.nickname, { color: colors.textMuted }]}>  ニックネームでOK</Text>
          </Text>
          <Text style={[styles.note, { color: colors.textMuted }]}>授乳ボタンは、名前の下で選んだ種類で記録します。あとから変えられます。</Text>
        </View>
        {childFields.map((child, index) => (
          <View
            key={child.key}
            style={[styles.card, { backgroundColor: colors.surface, boxShadow: '0 2px 10px rgba(168, 110, 90, 0.08)' }]}>
            <View style={styles.cardRow}>
              <ChildFace color={child.color} size={FACE_SIZE} />
              <View style={styles.cardField}>
                <TextField
                  label={`${index + 1}人目の名前`}
                  hideLabel
                  trailing={
                    canRemoveChild ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${index + 1}人目を消す`}
                        hitSlop={4}
                        onPress={() => onRemoveChild(child.key)}
                        style={styles.remove}>
                        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                          <Path d="M6 6l12 12M18 6L6 18" stroke={colors.textMuted} strokeWidth={2} strokeLinecap="round" />
                        </Svg>
                      </Pressable>
                    ) : null
                  }
                  value={child.name}
                  onChangeText={(name) => onChangeChildName(child.key, name)}
                  placeholder={CHILD_PLACEHOLDERS[index]}
                  error={child.error}
                  maxLength={CHILD_NAME_MAX_LENGTH}
                  returnKeyType={index === childFields.length - 1 ? 'done' : 'next'}
                  onSubmitEditing={index === childFields.length - 1 ? onSubmit : undefined}
                />
              </View>
            </View>
            <View style={styles.kind}>
              <KindSegment
                value={child.kind}
                onChange={(kind) => onChangeChildKind(child.key, kind)}
                accessibilityLabel={`${index + 1}人目のいつもの種類`}
                compact
              />
            </View>
          </View>
        ))}
        {canAddChild && (
          <Pressable
            accessibilityRole="button"
            onPress={onAddChild}
            style={({ pressed }) => [styles.add, { borderColor: colors.accent }, pressed && { opacity: 0.6 }]}>
            <Text style={[styles.addLabel, { color: colors.accent }]}>＋ 子どもを追加({MAX_CHILDREN}人まで)</Text>
          </Pressable>
        )}
      </View>

      <Text style={[styles.error, { color: colors.accent }]} accessibilityLiveRegion="polite">
        {error ?? ''}
      </Text>
    </FormScreen>
  );
};

const FACE_SIZE = 44;
const FACE_GAP = 12;

const styles = StyleSheet.create({
  header: { height: 64, justifyContent: 'center' },
  title: { fontFamily: fonts.roundedBold, fontSize: 24, lineHeight: 34, paddingTop: 4 },
  section: { gap: 10, marginTop: 24 },
  heading: { gap: 4 },
  sectionTitle: { fontSize: 14, fontWeight: '700' },
  nickname: { fontSize: 12, fontWeight: '400' },
  note: { fontSize: 12, lineHeight: 18 },
  card: { borderRadius: sizes.radius.card, padding: 14, gap: 10 },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: FACE_GAP },
  cardField: { flex: 1, minWidth: 0 },
  kind: { marginLeft: FACE_SIZE + FACE_GAP }, // 名前の欄と左をそろえ、その子の設定だと分かるように
  remove: { width: sizes.minTouch, height: sizes.minTouch, alignItems: 'center', justifyContent: 'center' },
  add: { minHeight: sizes.button, borderRadius: sizes.radius.button, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  addLabel: { fontSize: 15, fontWeight: '700' },
  error: { fontSize: 13, lineHeight: 20, marginTop: 12, marginBottom: 16, textAlign: 'center' },
});
