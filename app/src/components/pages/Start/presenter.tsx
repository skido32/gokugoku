import type { FC } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { BackButton } from '@/components/BackButton';
import { ChoiceCard } from '@/components/ChoiceCard';
import { FormScreen } from '@/components/FormScreen';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  name: string;
  onBack: () => void;
  onCreateFamily: () => void;
  onJoin: () => void;
  onTransfer: () => void;
};

export const StartPresenter: FC<Props> = ({ name, onBack, onCreateFamily, onJoin, onTransfer }) => {
  const { colors } = useTheme();

  return (
    <FormScreen
      background={
        <Svg width="100%" height={200} viewBox="0 0 390 200" preserveAspectRatio="none">
          <Path d="M0 0H390V150C320 186 250 140 190 162C120 188 60 146 0 166Z" fill={colors.accentSoft} />
        </Svg>
      }
      footer={
        <Pressable accessibilityRole="button" onPress={onTransfer} style={styles.transfer}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Rect x={7} y={2.5} width={10} height={19} rx={2.5} stroke={colors.accent} strokeWidth={1.8} />
            <Path d="M11 18.5h2" stroke={colors.accent} strokeWidth={1.8} strokeLinecap="round" />
          </Svg>
          <Text style={[styles.transferLabel, { color: colors.accent }]}>機種変更で引き継ぐ方はこちら</Text>
        </Pressable>
      }>
      <View style={styles.header}>
        <BackButton onPress={onBack} />
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {name ? `${name}さん、\n` : ''}どちらではじめますか？
      </Text>

      <View style={styles.choices}>
        <ChoiceCard
          title="家族をつくる"
          description="はじめて使う方。子どもを登録して、パートナーを招待します"
          highlighted
          onPress={onCreateFamily}
          icon={
            <Svg width={64} height={64} viewBox="0 0 64 64">
              <Circle cx={32} cy={32} r={32} fill="#FBE3E8" />
              <Path d="M16 34l16-14 16 14v14a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2z" fill="#FFFFFF" stroke="#E07D95" strokeWidth={2.5} strokeLinejoin="round" />
              <Circle cx={27} cy={40} r={4} fill="#CFE0F5" />
              <Circle cx={37} cy={40} r={4} fill="#FBD3DD" />
            </Svg>
          }
        />
        <ChoiceCard
          title="招待コードで参加"
          description="パートナーから、招待が届いた方"
          onPress={onJoin}
          icon={
            <Svg width={64} height={64} viewBox="0 0 64 64">
              <Circle cx={32} cy={32} r={32} fill="#DCEAF8" />
              <Rect x={16} y={22} width={32} height={22} rx={4} fill="#FFFFFF" stroke="#5F8CC4" strokeWidth={2.5} />
              <Path d="M17 24l15 11 15-11" fill="none" stroke="#5F8CC4" strokeWidth={2.5} strokeLinejoin="round" />
              <Path d="M44 16l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z" fill="#E07D95" />
            </Svg>
          }
        />
      </View>
    </FormScreen>
  );
};

const styles = StyleSheet.create({
  header: { height: 64, justifyContent: 'center' },
  title: { fontFamily: fonts.roundedBold, fontSize: 24, lineHeight: 34, paddingTop: 12, paddingHorizontal: 4 },
  choices: { gap: 14, marginTop: 56 },
  transfer: { alignSelf: 'center', minHeight: sizes.minTouch, flexDirection: 'row', alignItems: 'center', gap: 6 },
  transferLabel: { fontSize: 14, fontWeight: '500' },
});
