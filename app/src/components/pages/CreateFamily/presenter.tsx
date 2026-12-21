import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { KindSegment } from '@/components/KindSegment';
import { TextField } from '@/components/TextField';
import { childPalette, fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FeedingKind } from '@/lib/api';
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
  const { scheme, colors } = useTheme();

  return (
    <FormScreen footer={<Button label="家族をつくる" onPress={onSubmit} disabled={!canSubmit} loading={submitting} />}>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        家族をつくりましょう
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
        <Text style={[styles.sectionTitle, { color: colors.text }]}>子どもの名前</Text>
        <Text style={[styles.note, { color: colors.textMuted }]}>
          ニックネームでも大丈夫です。1人目はホームの左、2人目は右に並びます。
        </Text>
        <Text style={[styles.note, { color: colors.textMuted }]}>授乳ボタンは、名前の下で選んだ種類で記録します。あとから変えられます。</Text>
        {childFields.map((child, index) => (
          <View key={child.key} style={styles.child}>
          <TextField
            label={`${index + 1}人目`}
            labelAccessory={<View style={[styles.dot, { backgroundColor: childPalette[scheme][child.color].fill }]} />}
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
          <KindSegment
            value={child.kind}
            onChange={(kind) => onChangeChildKind(child.key, kind)}
            accessibilityLabel={`${index + 1}人目のいつもの種類`}
            compact
          />
          </View>
        ))}
        {canAddChild && (
          <Pressable accessibilityRole="button" onPress={onAddChild} style={styles.add}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path d="M12 5v14M5 12h14" stroke={colors.accent} strokeWidth={2.2} strokeLinecap="round" />
            </Svg>
            <Text style={[styles.addLabel, { color: colors.accent }]}>子どもを追加する</Text>
          </Pressable>
        )}
      </View>

      <Text style={[styles.error, { color: colors.accent }]} accessibilityLiveRegion="polite">
        {error ?? ''}
      </Text>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  header: { height: 64, justifyContent: 'center' },
  title: { fontFamily: fonts.roundedBold, fontSize: 24, lineHeight: 34, paddingTop: 4 },
  section: { gap: 14, marginTop: 28 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  note: { fontSize: 13, lineHeight: 20, marginTop: -6 },
  child: { gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  remove: { width: sizes.minTouch, height: sizes.minTouch, alignItems: 'center', justifyContent: 'center' },
  add: { alignSelf: 'flex-start', minHeight: sizes.minTouch, flexDirection: 'row', alignItems: 'center', gap: 6 },
  addLabel: { fontSize: 15, fontWeight: '700' },
  error: { fontSize: 13, lineHeight: 20, marginTop: 12, marginBottom: 16, textAlign: 'center' },
});
