import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { familyKeys, useFamily } from '@/hooks/use-family';
import { requireToken, sessionKeys, useSession } from '@/hooks/use-session';
import { api, type Me } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { FAMILY_NAME_MAX_LENGTH, normalizeName, validateName } from '@/lib/name';

// 設定 → 家族の名前(F-FAM-1)。作るときに打ち間違えても直せるように。招待された人の参加の確認に出る
export const useSettingsFamilyName = () => {
  const queryClient = useQueryClient();
  const { me } = useSession();
  const family = useFamily();
  const current = family.data?.name ?? me?.family?.name ?? '';
  const [name, setName] = useState(current);
  const validation = validateName(name, FAMILY_NAME_MAX_LENGTH);

  const save = useMutation({
    mutationFn: (value: string) => api.updateFamily(requireToken(queryClient), value),
    onSuccess: (updated) => {
      queryClient.setQueryData(familyKeys.detail, updated);
      queryClient.setQueryData<Me>(sessionKeys.me, (current) => (current?.family ? { ...current, family: { ...current.family, name: updated.name } } : current));
      router.back();
    },
  });

  return {
    name,
    maxLength: FAMILY_NAME_MAX_LENGTH,
    onChangeName: (text: string) => {
      setName(text);
      save.reset();
    },
    error:
      validation === 'too_long'
        ? `${FAMILY_NAME_MAX_LENGTH}文字までにしてください`
        : save.error
          ? errorMessage(save.error)
          : null,
    canSave: validation === null && normalizeName(name) !== current,
    saving: save.isPending,
    onSave: () => {
      if (validation === null) save.mutate(normalizeName(name));
    },
    onBack: () => router.back(),
  };
};
