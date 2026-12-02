import type { FC, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { DateTimeField } from '@/components/DateTimeField';
import { FormScreen } from '@/components/FormScreen';
import { TextField } from '@/components/TextField';
import { CHILD_COLORS, fonts, sizes, type ChildColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FeedingKind } from '@/lib/api';
import { COLOR_LABELS } from '@/lib/child';
import { FEEDING_KINDS, KIND_LABELS } from '@/lib/feeding';
import { CHILD_NAME_MAX_LENGTH } from '@/lib/name';

const KIND_HINTS: Record<FeedingKind, string | null> = {
  formula: null,
  breast: null,
  mixed: '母乳のあとに、ミルクを足すとき',
};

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
          <View style={styles.colors} accessibilityRole="radiogroup">
            {CHILD_COLORS.map((option) => {
              const used = usedColors.includes(option);
              const selected = option === color;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityLabel={used ? `${COLOR_LABELS[option]}(ほかの子が使っています)` : COLOR_LABELS[option]}
                  accessibilityState={{ selected, disabled: used }}
                  disabled={used}
                  onPress={() => onChangeColor(option)}
                  style={[styles.swatchTouch, selected && { borderColor: colors.text }]}>
                  <View style={[styles.swatch, { backgroundColor: childColors[option].fill }, used && styles.used]}>
                    {selected ? <Check color={childColors[option].onFill} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </Field>

        <Field label="いつもの種類" help="授乳ボタンを押すと、この種類で記録します">
          <View style={styles.options} accessibilityRole="radiogroup">
            {FEEDING_KINDS.map((option) => {
              const selected = option === kind;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => onChangeKind(option)}
                  style={[
                    styles.option,
                    { backgroundColor: colors.surface, borderColor: selected ? colors.accent : colors.border },
                  ]}>
                  <Text style={[styles.optionLabel, { color: selected ? colors.accent : colors.text }]}>{KIND_LABELS[option]}</Text>
                  {KIND_HINTS[option] ? (
                    <Text style={[styles.optionHint, { color: colors.textMuted }]}>{KIND_HINTS[option]}</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Field>

        {positionCount > 1 ? (
          <Field label="並び順" help="ホームでの並び。移動先の子と入れ替わります">
            <View style={styles.positions} accessibilityRole="radiogroup">
              {Array.from({ length: positionCount }, (_, index) => {
                const selected = index === position;
                return (
                  <Pressable
                    key={index}
                    accessibilityRole="radio"
                    accessibilityLabel={`${index + 1}番目`}
                    accessibilityState={{ selected }}
                    onPress={() => onChangePosition(index)}
                    style={[
                      styles.position,
                      selected
                        ? { backgroundColor: colors.accent, borderColor: colors.accent }
                        : { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}>
                    <Text style={[styles.positionLabel, { color: selected ? colors.onAccent : colors.text }]}>{index + 1}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Field>
        ) : null}

        {birthday ? (
          <View style={styles.birthday}>
            <DateTimeField label="生年月日(任意)" mode="date" value={birthday} {...birthdayRange} onChange={onChangeBirthday} />
            <Pressable accessibilityRole="button" accessibilityLabel="生年月日を消す" onPress={() => onChangeBirthday(null)} style={styles.clear}>
              <Text style={[styles.clearLabel, { color: colors.textMuted }]}>消す</Text>
            </Pressable>
          </View>
        ) : (
          <Field label="生年月日(任意)">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="生年月日を入れる"
              onPress={() => onChangeBirthday(birthdayRange.maximumDate)}
              style={[styles.addBirthday, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.addBirthdayLabel, { color: colors.accent }]}>入れる</Text>
            </Pressable>
          </Field>
        )}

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

const Field: FC<{ label: string; help?: string; children: ReactNode }> = ({ label, help, children }) => {
  const { colors } = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.text }]}>{label}</Text>
      {children}
      {help ? <Text style={[styles.help, { color: colors.textMuted }]}>{help}</Text> : null}
    </View>
  );
};

const Check: FC<{ color: string }> = ({ color }) => (
  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const SWATCH = 40;

const styles = StyleSheet.create({
  birthday: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  clear: { minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 8 },
  clearLabel: { fontSize: 14, fontWeight: '700' },
  addBirthday: { alignSelf: 'flex-start', minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: 20, borderRadius: sizes.radius.input, borderWidth: 2 },
  addBirthdayLabel: { fontSize: 16, fontWeight: '700' },
  header: { height: 64, flexDirection: 'row', alignItems: 'center', gap: 4 },
  title: { flex: 1, fontFamily: fonts.roundedBold, fontSize: 20 },
  fields: { gap: 24, paddingTop: 8, paddingBottom: 24 },
  labelDot: { width: 12, height: 12, borderRadius: 6 },
  field: { gap: 8 },
  fieldLabel: { fontSize: 14, fontWeight: '700' },
  help: { fontSize: 12, lineHeight: 18 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatchTouch: {
    width: SWATCH + 10,
    height: SWATCH + 10,
    borderRadius: (SWATCH + 10) / 2,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2, alignItems: 'center', justifyContent: 'center' },
  used: { opacity: 0.25 },
  options: { gap: 8 },
  option: { minHeight: sizes.button, borderRadius: sizes.radius.input, borderWidth: 2, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center' },
  optionLabel: { fontSize: 17, fontWeight: '700' },
  optionHint: { fontSize: 12, marginTop: 2 },
  positions: { flexDirection: 'row', gap: 8 },
  position: {
    width: sizes.button,
    height: sizes.button,
    borderRadius: sizes.radius.input,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  positionLabel: { fontFamily: fonts.roundedBold, fontSize: 20 },
  error: { fontSize: 13, lineHeight: 20 },
  delete: { minHeight: sizes.button, alignItems: 'center', justifyContent: 'center' },
  deleteLabel: { fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.6 },
  loading: { flex: 1, justifyContent: 'center' },
});
