import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';

import { requireToken } from '@/hooks/use-session';
import { api, isApiError, type DashboardChild, type FeedingResult } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { RETENTION_DAYS } from '@/lib/history';
import { withRetry } from '@/lib/retry';

export type AddFeedingChild = Pick<DashboardChild, 'id' | 'name' | 'color'>;

// 時刻を指定した、後追いの記録(F-FEED-9)。子どもと時刻だけを選び、種類はいつもの種類で記録する。
// 種類と量は、記録したあとに、履歴の入力で直す(ホームの記録と同じ流れ)
export const useAddFeeding = ({
  childOptions,
  initialChildIds,
  now,
  onCreated,
}: {
  childOptions: AddFeedingChild[];
  initialChildIds: string[]; // 最初に選んでおく子ども(ふつうは空。だれに足すかを、毎回選んでもらう)
  now: Date; // サーバーの時刻に合わせた「いま」。これより後は選べない
  onCreated: (result: FeedingResult) => void;
}) => {
  const queryClient = useQueryClient();
  // 開いている間は同じキーで送る(応答が届かず押し直しても、二重に記録しない)
  const [clientRequestId] = useState(() => Crypto.randomUUID());
  const [childIds, setChildIds] = useState(initialChildIds);
  const [fedAt, setFedAt] = useState(now);

  const create = useMutation({
    mutationFn: () =>
      withRetry(() =>
        api.createFeeding(requireToken(queryClient), {
          client_request_id: clientRequestId,
          // 子どもの並び順で送る
          child_ids: childOptions.filter((child) => childIds.includes(child.id)).map((child) => child.id),
          fed_at: fedAt.toISOString(),
        }),
      ),
    onSuccess: (result) => onCreated(result),
  });

  return {
    choices: childOptions.map((child) => ({ ...child, selected: childIds.includes(child.id) })),
    onToggleChild: (id: string) => {
      create.reset();
      setChildIds((current) => (current.includes(id) ? current.filter((other) => other !== id) : [...current, id]));
    },
    fedAt,
    minimumDate: new Date(now.getTime() - RETENTION_DAYS * 24 * 60 * 60_000 + 60 * 60_000),
    maximumDate: now,
    onChangeFedAt: (value: Date) => {
      create.reset();
      setFedAt(value);
    },
    canSubmit: childIds.length > 0,
    submitting: create.isPending,
    error: create.error
      ? isApiError(create.error, 'validation_failed') && create.error.details.fed_at
        ? `その時刻には記録できません。未来や、${RETENTION_DAYS}日より前は選べません。`
        : errorMessage(create.error)
      : null,
    onSubmit: () => {
      if (childIds.length > 0 && !create.isPending) create.mutate();
    },
  };
};
