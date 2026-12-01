import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { dashboardKeys } from '@/hooks/use-dashboard';
import { familyKeys } from '@/hooks/use-family';
import { requireToken, sessionKeys, useSession } from '@/hooks/use-session';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { NAME_MAX_LENGTH, normalizeName, validateName } from '@/lib/name';

// 設定 → 呼び名(F-FAM-1)。履歴やメンバーの一覧に出る名前
export const useSettingsName = () => {
  const queryClient = useQueryClient();
  const { me } = useSession();
  const current = me?.user.name ?? '';
  const [name, setName] = useState(current);
  const validation = validateName(name);

  const save = useMutation({
    mutationFn: (value: string) => api.updateMe(requireToken(queryClient), value),
    onSuccess: async (updated) => {
      queryClient.setQueryData(sessionKeys.me, updated);
      // メンバーの一覧と、ホームの記録者の名前も変わる
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: familyKeys.detail }),
        queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]);
      router.back();
    },
  });

  return {
    name,
    maxLength: NAME_MAX_LENGTH,
    onChangeName: (text: string) => {
      setName(text);
      save.reset();
    },
    error:
      validation === 'too_long'
        ? `${NAME_MAX_LENGTH}文字までにしてください`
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
