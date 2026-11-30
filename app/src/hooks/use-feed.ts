import { useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { useRef, useState } from 'react';

import { dashboardKeys } from '@/hooks/use-dashboard';
import { requireToken } from '@/hooks/use-session';
import { api, type FeedingKind, type FeedingResult } from '@/lib/api';
import { emptyOverlay, type LocalFeed, type Overlay } from '@/lib/home-view';
import { isRetryable, withRetry } from '@/lib/retry';

// 授乳の記録・取り消し・種類の変更(F-FEED-1〜11)。
// 押した瞬間に画面へ出し(楽観的更新)、通信は裏で行う。失敗したら同じ client_request_id で送り直す(design.md 4.9)
export function useFeed({ offset }: { offset: number }) {
  const queryClient = useQueryClient();
  const [overlay, setOverlay] = useState<Overlay>(emptyOverlay);
  const [error, setError] = useState<string | null>(null);
  // 送信中の記録の、応答の待ち(送信中に取り消されたら、応答を待ってから消すため)
  const requests = useRef(new Map<string, Promise<FeedingResult | null>>());

  const updateFeed = (clientRequestId: string, patch: Partial<LocalFeed>) =>
    setOverlay((current) => ({
      ...current,
      feeds: current.feeds.map((feed) => (feed.clientRequestId === clientRequestId ? { ...feed, ...patch } : feed)),
    }));

  const refresh = () => queryClient.invalidateQueries({ queryKey: dashboardKeys.all });

  const send = (feed: LocalFeed) => {
    const token = requireToken(queryClient);
    updateFeed(feed.clientRequestId, { status: 'sending' });
    const body = { client_request_id: feed.clientRequestId, child_ids: feed.childIds, fed_at: feed.fedAt };
    const promise = withRetry(() => api.createFeeding(token, body)).then(
      (result) => {
        updateFeed(feed.clientRequestId, { status: 'sent', result });
        refresh();
        return result;
      },
      (failure: unknown) => {
        if (isRetryable(failure)) {
          updateFeed(feed.clientRequestId, { status: 'unsent' }); // 手で再送できるように残す
        } else {
          // 子どもが削除された など。送り直しても通らないので、仮の記録を消す
          setOverlay((current) => ({ ...current, feeds: current.feeds.filter((item) => item !== feed && item.clientRequestId !== feed.clientRequestId) }));
          setError('記録できませんでした。画面を更新して、もう一度お試しください。');
          refresh();
        }
        return null;
      },
    );
    requests.current.set(feed.clientRequestId, promise);
    return promise;
  };

  const findFeed = (clientRequestId: string) => overlay.feeds.find((feed) => feed.clientRequestId === clientRequestId);

  return {
    overlay,
    error,
    clearError: () => setError(null),

    // 記録する。時刻は、押した瞬間(サーバーの時刻に合わせた端末の時刻。F-FEED-2)
    feed: (childIds: string[]) => {
      const feed: LocalFeed = {
        clientRequestId: Crypto.randomUUID(),
        childIds,
        fedAt: new Date(Date.now() + offset).toISOString(),
        status: 'sending',
        result: null,
      };
      setOverlay((current) => ({ ...current, feeds: [...current.feeds, feed] }));
      return { clientRequestId: feed.clientRequestId, result: send(feed) };
    },

    // 未送信の記録を、同じ client_request_id で送り直す(二重には記録されない)
    resend: (clientRequestId: string) => {
      const feed = findFeed(clientRequestId);
      if (feed && feed.status === 'unsent') send(feed);
    },

    // 取り消す(「全員」はまとめて)。未送信でも、届いていた場合に備えて、送り直してから消す
    undo: (clientRequestId: string) => {
      const feed = findFeed(clientRequestId);
      if (!feed) return;
      setOverlay((current) => ({ ...current, undone: new Set(current.undone).add(clientRequestId) }));
      const pending = feed.result
        ? Promise.resolve(feed.result)
        : feed.status === 'unsent'
          ? send(feed)
          : (requests.current.get(clientRequestId) ?? Promise.resolve(null));

      pending.then(async (result) => {
        if (!result) return; // 届いていない(記録はない)
        try {
          await withRetry(() => api.undoOperation(requireToken(queryClient), result.operation_id));
          refresh();
        } catch {
          setOverlay((current) => {
            const undone = new Set(current.undone);
            undone.delete(clientRequestId);
            return { ...current, undone };
          });
          setError('取り消せませんでした。履歴から削除してください。');
        }
      });
    },

    // 記録した直後に、種類を1タップで変える(F-FEED-11)。母乳にすると量は空になる
    changeKind: (clientRequestId: string, kind: FeedingKind) => {
      const feed = findFeed(clientRequestId);
      if (!feed?.result) return;
      const ids = feed.result.feedings.map((feeding) => feeding.id);
      setOverlay((current) => ({ ...current, kinds: { ...current.kinds, ...Object.fromEntries(ids.map((id) => [id, kind])) } }));

      const token = requireToken(queryClient);
      Promise.all(ids.map((id) => withRetry(() => api.updateFeeding(token, id, { kind })))).then(
        (updated) => {
          updateFeed(clientRequestId, { result: { ...feed.result!, feedings: updated } });
          refresh();
        },
        () => {
          setOverlay((current) => ({
            ...current,
            kinds: Object.fromEntries(Object.entries(current.kinds).filter(([id]) => !ids.includes(id))),
          }));
          setError('種類を変えられませんでした。履歴から直してください。');
        },
      );
    },
  };
}
