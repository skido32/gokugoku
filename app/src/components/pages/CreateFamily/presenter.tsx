import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { FormScreen } from '@/components/FormScreen';
import { useTheme } from '@/hooks/use-theme';

// 次の PR で作る(仮の画面)
export const CreateFamilyPresenter: FC<{ onBack: () => void }> = ({ onBack }) => {
  const { colors } = useTheme();

  return (
    <FormScreen>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
      </View>
      <Text style={{ color: colors.textMuted }}>「家族をつくる」は、これから作ります。</Text>
    </FormScreen>
  );
};

const styles = StyleSheet.create({ header: { height: 64, justifyContent: 'center' } });
