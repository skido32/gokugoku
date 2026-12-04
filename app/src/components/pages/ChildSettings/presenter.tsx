import type { FC } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { TextField } from '@/components/TextField';
import { fonts, sizes, type ChildColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FeedingKind } from '@/lib/api';
import { CHILD_NAME_MAX_LENGTH } from '@/lib/name';

import { BirthdayField } from './BirthdayField';
import { ColorPicker } from './ColorPicker';
import { Field } from './Field';
import { KindPicker } from './KindPicker';
import { PositionPicker } from './PositionPicker';

type Props = {
  isNew: boolean;
  title: string;
  name: string;
  nameError: string | null;
  onChangeName: (name: string) => void;
  color: ChildColor;
  usedColors: string[];
  onChangeColor: (color: ChildColor) => void;
  kind: FeedingKind;
  onChangeKind: (kind: FeedingKind) => void;
  position: number;
  positionCount: number;
  onChangePosition: (position: number) => void;
  birthday: Date | null;
  birthdayRange: { minimumDate: Date; maximumDate: Date };
  onChangeBirthday: (date: Date | null) => void;
  canSave: boolean;
  saving: boolean;
  onSave: () => void;
  error: string | null;
  canDelete: boolean;
  deleting: boolean;
  onDelete: () => void;
  onBack: () => void;
};

export const ChildSettingsPresenter: FC<Props> = ({
  isNew,
  title,
  name,
  nameError,
  onChangeName,
  color,
  usedColors,
  onChangeColor,
  kind,
  onChangeKind,
  position,
  positionCount,
  onChangePosition,
  birthday,
  birthdayRange,
  onChangeBirthday,
  canSave,
  saving,
  onSave,
  error,
  canDelete,
  deleting,
  onDelete,
  onBack,
}) => {
  const { colors, childColors } = useTheme();

  return (
    <FormScreen footer={<Button label={isNew ? '追加する' : '保存する'} onPress={onSave} disabled={!canSave} loading={saving} />}>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
        <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.text }]}>
          {title}
        </Text>
      </View>

      <View style={styles.fields}>
        <TextField
          label="名前"
          labelAccessory={<View style={[styles.labelDot, { backgroundColor: childColors[color].fill }]} />}
          value={name}
          onChangeText={onChangeName}
          placeholder="ニックネームでも大丈夫です"
          error={nameError}
          maxLength={CHILD_NAME_MAX_LENGTH}
          returnKeyType="done"
          autoFocus={isNew}
        />

        <Field label="色">
          <ColorPicker value={color} usedColors={usedColors} onChange={onChangeColor} />
        </Field>

        <Field label="いつもの種類" help="授乳ボタンを押すと、この種類で記録します">
          <KindPicker value={kind} onChange={onChangeKind} />
        </Field>

        {positionCount > 1 ? (
          <Field label="並び順" help="ホームでの並び。移動先の子と入れ替わります">
            <PositionPicker value={position} count={positionCount} onChange={onChangePosition} />
          </Field>
        ) : null}

        <BirthdayField value={birthday} range={birthdayRange} onChange={onChangeBirthday} />

        {error ? (
          <Text style={[styles.error, { color: colors.accent }]} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}

        {canDelete ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: deleting }}
            disabled={deleting}
            onPress={onDelete}
            style={({ pressed }) => [styles.delete, pressed && styles.pressed]}>
            {deleting ? (
              <ActivityIndicator color={colors.accent} />
            ) : (
              <Text style={[styles.deleteLabel, { color: colors.accent }]}>この子を削除する</Text>
            )}
          </Pressable>
        ) : null}
      </View>
    </FormScreen>
  );
};

export const ChildSettingsLoading: FC = () => {
  const { colors } = useTheme();

  return (
    <View style={[styles.loading, { backgroundColor: colors.background }]}>
      <ActivityIndicator color={colors.accent} />
    </View>
  );
};

const styles = StyleSheet.create({
  header: { height: 64, flexDirection: 'row', alignItems: 'center', gap: 4 },
  title: { flex: 1, fontFamily: fonts.roundedBold, fontSize: 20 },
  fields: { gap: 24, paddingTop: 8, paddingBottom: 24 },
  labelDot: { width: 12, height: 12, borderRadius: 6 },
  error: { fontSize: 13, lineHeight: 20 },
  delete: { minHeight: sizes.button, alignItems: 'center', justifyContent: 'center' },
  deleteLabel: { fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.6 },
  loading: { flex: 1, justifyContent: 'center' },
});
