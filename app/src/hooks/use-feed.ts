import { useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { useRef, useState } from 'react';

import { dashboardKeys } from '@/hooks/use-dashboard';
import { requireToken } from '@/hooks/use-session';
import { api, type Dashboard, type FeedingResult } from '@/lib/api';
import { emptyOverlay, markSeen, type FeedingEdit, type LocalFeed, type Overlay } from '@/lib/home-view';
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
          // 子どもが削除された など。送り直しても通らないので、仮の記録を消し、最新の内容を取り直す。
          // スマホのアプリに「画面の更新」という操作はないため、次にすること(もう一度押す)を伝える。帯はボタンに重なるので、短くする
          setOverlay((current) => ({ ...current, feeds: current.feeds.filter((item) => item !== feed && item.clientRequestId !== feed.clientRequestId) }));
          setError('記録できませんでした。子どもの設定が変わった可能性があります。もう一度押してください。');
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

    // ポーリングの内容を受け取る。現れた記録は、以後サーバーの内容に任せる
    observe: (dashboard: Dashboard) => setOverlay((current) => markSeen(current, dashboard)),

    // 記録する。時刻は、押した瞬間(サーバーの時刻に合わせた端末の時刻。F-FEED-2)
    feed: (childIds: string[]) => {
      const feed: LocalFeed = {
        clientRequestId: Crypto.randomUUID(),
        childIds,
        fedAt: new Date(Date.now() + offset).toISOString(),
        status: 'sending',
        result: null,
        seen: false,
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

    // 記録した直後に、種類や量を直す(F-FEED-4, F-FEED-11)。母乳にすると量は空になる。
    // edits を省いた記録は変えない。すぐに画面へ出し、記録ごとに PATCH を送る
    edit: (clientRequestId: string, edits: Record<string, FeedingEdit>) => {
      const feed = findFeed(clientRequestId);
      if (!feed?.result) return;
      const ids = feed.result.feedings.map((feeding) => feeding.id).filter((id) => edits[id] !== undefined);
      if (ids.length === 0) return;
      setOverlay((current) => ({ ...current, edits: { ...current.edits, ...edits } }));

      const token = requireToken(queryClient);
      Promise.all(
        ids.map((id) => {
          const { kind, amount_ml } = edits[id];
          const body = amount_ml === undefined ? { kind } : { kind, amount_ml: kind === 'breast' ? null : amount_ml };
          return withRetry(() => api.updateFeeding(token, id, body));
        }),
      ).then(
        (updated) => {
          const byId = new Map(updated.map((feeding) => [feeding.id, feeding]));
          setOverlay((current) => ({
            ...current,
            feeds: current.feeds.map((item) =>
              item.clientRequestId === clientRequestId && item.result
                ? { ...item, result: { ...item.result, feedings: item.result.feedings.map((feeding) => byId.get(feeding.id) ?? feeding) } }
                : item,
            ),
          }));
          refresh();
        },
        () => {
          setOverlay((current) => ({
            ...current,
            edits: Object.fromEntries(Object.entries(current.edits).filter(([id]) => !ids.includes(id))),
          }));
          setError('直せませんでした。履歴から直してください。');
        },
      );
    },
  };
}
