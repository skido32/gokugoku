import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { CHILD_COLORS, type ChildColor } from '@/constants/theme';
import { enterFamily, recoverJoinedFamily, requireToken } from '@/hooks/use-session';
import { api, type FeedingKind } from '@/lib/api';
import { MAX_CHILDREN } from '@/lib/child';
import { errorMessage } from '@/lib/error-message';
import { CHILD_NAME_MAX_LENGTH, FAMILY_NAME_MAX_LENGTH, normalizeName, validateName } from '@/lib/name';
import { deviceTimeZone } from '@/lib/time-zone';

const INITIAL_CHILDREN = 2; // ふたご向け。1人や3〜4人にも変えられる

export type ChildDraft = { key: number; name: string; kind: FeedingKind; color: ChildColor; error: string | null };

const DEFAULT_KIND: FeedingKind = 'formula'; // API の既定と同じ(F-CHILD-5)

const tooLong = (name: string, max: number) => (validateName(name, max) === 'too_long' ? `${max}文字までにしてください` : null);

// 初回③ 家族をつくる(ui-brief.md 5.2)。家族名と子どもの名前を入れ、まとめて作る。
// 作った後は、パートナーを招待する画面に進む(そこを閉じるまで、ホームには切り替えない)
export const useCreateFamily = () => {
  const queryClient = useQueryClient();
  const [familyName, setFamilyName] = useState('');
  const [children, setChildren] = useState<{ key: number; name: string; kind: FeedingKind }[]>(() =>
    Array.from({ length: INITIAL_CHILDREN }, (_, key) => ({ key, name: '', kind: DEFAULT_KIND })),
  );
  const [nextKey, setNextKey] = useState(INITIAL_CHILDREN);

  // 空の欄は数えない。子どもが1人の人が、2つ目の欄を消さなくても進めるように
  const filled = children.filter((child) => normalizeName(child.name) !== '');

  const submit = useMutation({
    mutationFn: async () => {
      const token = requireToken(queryClient);
      const family = {
        name: normalizeName(familyName),
        time_zone: deviceTimeZone(),
        children: filled.map((child) => ({ name: normalizeName(child.name), default_feeding_kind: child.kind })),
      };
      return api.createFamily(token, family).catch((error) => recoverJoinedFamily(token, error));
    },
    onSuccess: (family) => {
      enterFamily(queryClient, family, { inviting: true });
      router.replace('/invite-partner');
    },
  });

  const valid =
    validateName(familyName, FAMILY_NAME_MAX_LENGTH) === null &&
    filled.length > 0 &&
    filled.every((child) => validateName(child.name, CHILD_NAME_MAX_LENGTH) === null);

  return {
    familyName,
    onChangeFamilyName: (text: string) => {
      setFamilyName(text);
      submit.reset();
    },
    familyNameError: tooLong(familyName, FAMILY_NAME_MAX_LENGTH),
    // 色は、並べた順に割り当てられる(API と同じ順)
    childFields: children.map<ChildDraft>((child, index) => ({
      ...child,
      color: CHILD_COLORS[index],
      error: tooLong(child.name, CHILD_NAME_MAX_LENGTH),
    })),
    onChangeChildName: (key: number, name: string) => {
      setChildren((list) => list.map((child) => (child.key === key ? { ...child, name } : child)));
      submit.reset();
    },
    // いつもの種類(F-CHILD-5)。母乳の家庭が、最初の記録から「ミルク」にならないように
    onChangeChildKind: (key: number, kind: FeedingKind) => {
      setChildren((list) => list.map((child) => (child.key === key ? { ...child, kind } : child)));
      submit.reset();
    },
    canAddChild: children.length < MAX_CHILDREN,
    onAddChild: () => {
      if (children.length >= MAX_CHILDREN) return;
      setChildren((list) => [...list, { key: nextKey, name: '', kind: DEFAULT_KIND }]);
      setNextKey((key) => key + 1);
    },
    canRemoveChild: children.length > 1,
    onRemoveChild: (key: number) => setChildren((list) => (list.length > 1 ? list.filter((child) => child.key !== key) : list)),
    error: submit.error ? errorMessage(submit.error) : null,
    canSubmit: valid,
    submitting: submit.isPending,
    onSubmit: () => {
      if (valid) submit.mutate();
    },
    onBack: () => router.back(),
  };
};
