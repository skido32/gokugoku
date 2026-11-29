import type { FC, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type FormScreenProps = {
  children: ReactNode;
  footer?: ReactNode; // 画面の下に置く主なボタン
  background?: ReactNode; // 上部の飾り(画面の幅いっぱいに、後ろに描く)
};

export const FormScreenPresenter: FC<FormScreenProps> = ({ children, footer, background }) => {
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {background && <View style={styles.background}>{background}</View>}
      <SafeAreaView style={styles.root}>
        <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer && <View style={styles.footer}>{footer}</View>}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  background: { ...StyleSheet.absoluteFill, bottom: undefined },
  content: { flexGrow: 1, paddingHorizontal: sizes.gutter + 4 },
  footer: { paddingHorizontal: sizes.gutter + 4, paddingTop: 12, paddingBottom: 8 },
});
