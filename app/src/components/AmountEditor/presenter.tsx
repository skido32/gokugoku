import type { FC } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { DateTimeField } from '@/components/DateTimeField';
import { fonts, sizes } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ChildSection, type ChildSectionProps } from './ChildSection';
import type { EditorItem } from './hooks';

const TIME_HINT = '未来の時刻と、90日より前は選べません';

type Props = Omit<ChildSectionProps, 'item' | 'draft' | 'showName'> & {
  title: string;
  items: EditorItem[];
  drafts: Record<string, ChildSectionProps['draft']>;
  time: { value: Date; minimumDate: Date; maximumDate: Date; onChange: (value: Date) => void } | null;
  onSave: () => void;
  onDelete?: () => void;
  onClose: () => void;
};

export const AmountEditorPresenter: FC<Props> = ({ title, items, drafts, time, onSave, onDelete, onClose, onDeleteItem, ...handlers }) => {
  const { colors } = useTheme();

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView edges={['bottom']} style={[styles.root, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            {title}
          </Text>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8} style={styles.close}>
            <Text style={[styles.closeLabel, { color: colors.accent }]}>閉じる</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {items.map((item) => (
            <ChildSection key={item.feedingId} item={item} draft={drafts[item.feedingId]} showName={items.length > 1}
              onDeleteItem={items.length > 1 ? onDeleteItem : undefined} // 1人の記録なら、下の「削除する」と同じため出さない
              {...handlers}
            />
          ))}
          {/* 時刻は種類・量の下(直すことが多いのは量と種類のため。design.md 5.3) */}
          {time ? (
            <DateTimeField
              label="時刻"
              value={time.value}
              minimumDate={time.minimumDate}
              maximumDate={time.maximumDate}
              hint={TIME_HINT}
              onChange={time.onChange}
            />
          ) : null}
          {onDelete ? (
            <Pressable accessibilityRole="button" onPress={onDelete} style={({ pressed }) => [styles.delete, pressed && { opacity: 0.6 }]}>
              <Text style={[styles.deleteLabel, { color: colors.accent }]}>
                {items.length > 1 ? `この記録を削除する(${items.length === 2 ? 'ふたり' : `${items.length}人`}分)` : 'この記録を削除する'}
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>
        <View style={styles.footer}>
          <Button label="保存する" onPress={onSave} />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: sizes.gutter + 4,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { flexShrink: 1, fontFamily: fonts.roundedBold, fontSize: 20 },
  close: { minHeight: sizes.minTouch, justifyContent: 'center' },
  closeLabel: { fontSize: 16, fontWeight: '700' },
  content: { padding: sizes.gutter + 4, gap: 28 },
  footer: { paddingHorizontal: sizes.gutter + 4, paddingTop: 8, paddingBottom: 8 },
  delete: { minHeight: sizes.button, alignItems: 'center', justifyContent: 'center' },
  deleteLabel: { fontSize: 16, fontWeight: '700' },
});
