import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/hooks/use-dashboard';
import { requireToken } from '@/hooks/use-session';
import { api } from '@/lib/api';

// 招待コード(['family', 'invitation', ...])とキーの先頭を分け、取り直しに巻き込まない
export const familyKeys = {
  detail: ['family', 'detail'] as const,
  children: ['children'] as const,
};

// 家族とメンバー(設定)
export function useFamily() {
  const queryClient = useQueryClient();
  return useQuery({ queryKey: familyKeys.detail, queryFn: () => api.getFamily(requireToken(queryClient)) });
}

// 子ども(設定)。並び順で返す
export function useChildren() {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: familyKeys.children,
    queryFn: async () => {
      const { children } = await api.getChildren(requireToken(queryClient));
      return [...children].sort((a, b) => a.position - b.position);
    },
  });
}

// 子どもを変えたら、設定とホームの両方を取り直す
export function refreshChildren(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: familyKeys.children }),
    queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
  ]);
}
