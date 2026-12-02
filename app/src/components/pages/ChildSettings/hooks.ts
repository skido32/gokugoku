import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import type { ChildColor } from '@/constants/theme';
import { refreshChildren, useChildren } from '@/hooks/use-family';
import { requireToken } from '@/hooks/use-session';
import { api, isApiError, type Child, type ChildChanges, type FeedingKind } from '@/lib/api';
import { firstFreeColor, fromBirthday, toBirthday } from '@/lib/child';
import { confirm } from '@/lib/confirm';
import { errorMessage } from '@/lib/error-message';
import { CHILD_NAME_MAX_LENGTH, normalizeName, validateName } from '@/lib/name';

type Draft = { name: string; color: ChildColor; default_feeding_kind: FeedingKind; position: number; birthday: string | null };

const toDraft = (child: Child): Draft => ({
  name: child.name,
  color: child.color,
  default_feeding_kind: child.default_feeding_kind,
  position: child.position,
  birthday: child.birthday,
});

function nameError(name: string, touched: boolean): string | null {
  const error = validateName(name, CHILD_NAME_MAX_LENGTH);
  if (error === 'too_long') return `${CHILD_NAME_MAX_LENGTH}文字までにしてください`;
  if (error === 'blank' && touched) return '名前を入れてください';
  return null;
}

function saveError(error: unknown): string {
  // 同時に、家族の他の人が同じ色を選んだ
  if (isApiError(error, 'validation_failed') && error.details.color?.includes('taken')) {
    return 'その色は、ほかの子が使っています。別の色を選んでください。';
  }
  if (isApiError(error, 'validation_failed') && error.details.birthday) {
    return '生年月日に、未来の日付は選べません。';
  }
  if (isApiError(error, 'validation_failed') && error.details.family?.includes('too_many_children')) {
    return '子どもは4人までです。';
  }
  return errorMessage(error);
}

// 子どもの追加・変更(F-CHILD-1, 2, 4, 5)。id が null なら追加
export const useChildSettings = (id: string | null) => {
  const queryClient = useQueryClient();
  const children = useChildren();
  const list = children.data ?? [];
  const child = id === null ? null : (list.find((candidate) => candidate.id === id) ?? null);
  const others = list.filter((candidate) => candidate.id !== id);

  // 元の値に、変えた項目だけを重ねる(元の値が取り直されても、変えていない項目は追従する)
  const base: Draft = child
    ? toDraft(child)
    : { name: '', color: firstFreeColor(others.map((o) => o.color)), default_feeding_kind: 'formula', position: list.length, birthday: null };
  const [changes, setChanges] = useState<Partial<Draft>>({});
  const [touched, setTouched] = useState(false);
  const [today] = useState(() => new Date()); // 開いたときの日付を、生年月日の上限にする
  const draft: Draft = { ...base, ...changes };

  const changed = (Object.keys(changes) as (keyof Draft)[]).filter((key) => changes[key] !== base[key]);
  const valid = validateName(draft.name, CHILD_NAME_MAX_LENGTH) === null;

  const save = useMutation({
    mutationFn: async () => {
      const token = requireToken(queryClient);
      const name = normalizeName(draft.name);
      if (child === null) {
        return api.createChild(token, {
          name,
          color: draft.color,
          default_feeding_kind: draft.default_feeding_kind,
          ...(draft.birthday ? { birthday: draft.birthday } : {}),
        });
      }
      const body: ChildChanges = {};
      for (const key of changed) Object.assign(body, { [key]: key === 'name' ? name : draft[key] });
      return api.updateChild(token, child.id, body);
    },
    onSuccess: async () => {
      await refreshChildren(queryClient);
      router.back();
    },
  });

  const remove = useMutation({
    mutationFn: (target: Child) => api.deleteChild(requireToken(queryClient), target.id),
    onSuccess: async () => {
      await refreshChildren(queryClient);
      router.back();
    },
  });

  const update = (patch: Partial<Draft>) => {
    setChanges((current) => ({ ...current, ...patch }));
    save.reset();
  };

  const status: 'loading' | 'error' | 'missing' | 'ready' = children.isPending
    ? 'loading'
    : children.isError
      ? 'error'
      : id !== null && child === null
        ? 'missing' // 家族の他の人が削除した
        : 'ready';

  // 開いている間に、家族の他の人が削除した
  const missing = status === 'missing';
  useEffect(() => {
    if (missing) router.back();
  }, [missing]);

  return {
    status,
    onRetry: () => children.refetch(),
    isNew: id === null,
    title: child ? child.name : '子どもを追加',
    name: draft.name,
    nameError: nameError(draft.name, touched),
    onChangeName: (name: string) => {
      setTouched(true);
      update({ name });
    },
    color: draft.color,
    usedColors: others.map((other) => other.color), // 家族の中で、色を重ねない(F-CHILD-4)
    onChangeColor: (color: ChildColor) => update({ color }),
    kind: draft.default_feeding_kind,
    onChangeKind: (kind: FeedingKind) => update({ default_feeding_kind: kind }),
    // 並び順は、変更のときだけ。移動先の子と入れ替わる(F-CHILD-4)
    position: draft.position,
    positionCount: child ? list.length : 0,
    onChangePosition: (position: number) => update({ position }),
    // 生年月日(任意。F-CHILD-1)。今日まで選べる
    birthday: draft.birthday === null ? null : fromBirthday(draft.birthday),
    birthdayRange: { minimumDate: new Date(today.getFullYear() - 20, 0, 1), maximumDate: today },
    onChangeBirthday: (date: Date | null) => update({ birthday: date === null ? null : toBirthday(date) }),
    canSave: valid && (child === null || changed.length > 0),
    saving: save.isPending,
    onSave: () => {
      setTouched(true);
      if (valid) save.mutate();
    },
    error: save.error ? saveError(save.error) : remove.error ? errorMessage(remove.error) : null,
    // 最後の1人は消せない(F-CHILD-3)
    canDelete: child !== null && list.length > 1,
    deleting: remove.isPending,
    onDelete: async () => {
      if (child === null) return;
      const ok = await confirm({
        title: `${child.name}を削除しますか？`,
        message: `${child.name}の記録も、すべて消えます。元に戻せません。`,
        confirmLabel: '削除する',
        destructive: true,
      });
      if (ok) remove.mutate(child);
    },
    onBack: () => router.back(),
  };
};
