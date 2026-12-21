import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/Button';
import { FormScreen } from '@/components/FormScreen';
import { TextField } from '@/components/TextField';
import { fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  name: string;
  maxLength: number;
  onChangeName: (text: string) => void;
  error: string | null;
  canSave: boolean;
  saving: boolean;
  onSave: () => void;
  onBack: () => void;
};

export const SettingsFamilyNamePresenter: FC<Props> = ({ name, maxLength, onChangeName, error, canSave, saving, onSave, onBack }) => {
  const { colors } = useTheme();

  return (
    <FormScreen footer={<Button label="保存する" onPress={onSave} disabled={!canSave} loading={saving} />}>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          家族の名前
        </Text>
      </View>
      <View style={styles.field}>
        <TextField
          label="家族の名前"
          value={name}
          onChangeText={onChangeName}
          help="パートナーを招待するときに表示されます"
          error={error}
          maxLength={maxLength}
          returnKeyType="done"
          onSubmitEditing={onSave}
          autoFocus
        />
      </View>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  header: { height: 64, flexDirection: 'row', alignItems: 'center', gap: 4 },
  title: { fontFamily: fonts.roundedBold, fontSize: 20 },
  field: { paddingTop: 8 },
});
