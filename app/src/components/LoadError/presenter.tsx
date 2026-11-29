import type { FC } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Mascot } from '@/components/Mascot';
import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const LoadErrorPresenter: FC<{ onRetry: () => void }> = ({ onRetry }) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Mascot size={72} />
      <Text style={[styles.message, { color: colors.text }]}>
        通信できませんでした。{'\n'}電波の良いところで、もう一度お試しください。
      </Text>
      <View style={styles.button}>
        <Button label="もう一度" onPress={onRetry} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, padding: sizes.gutter + 4 },
  message: { fontSize: 15, lineHeight: 26, textAlign: 'center' },
  button: { alignSelf: 'stretch' },
});
