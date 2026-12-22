import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import type { EditorItem } from '@/components/AmountEditor';
import { dashboardKeys, useDashboard } from '@/hooks/use-dashboard';
import { useFamily } from '@/hooks/use-family';
import { useNow } from '@/hooks/use-now';
import { requireToken } from '@/hooks/use-session';
import { api, isApiError, type DashboardChild, type Feeding, type FeedingResult } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { errorMessage } from '@/lib/error-message';
import { duplicateMessage, hasAmount, KIND_LABELS, recorderLabel } from '@/lib/feeding';
import { dayKey, dayLabel, BACKFILL_DAYS, groupHistory, timeLabel } from '@/lib/history';
import type { FeedingEdit } from '@/lib/home-view';
import { deviceTimeZone } from '@/lib/time-zone';

export const historyKeys = { all: ['feedings', 'history'] as const };

// oldest: そのページを読んだときの、一番古い記録の時刻(日の途中で切れたかを見るため。後で足した記録には影響されない)
type Page = { feedings: Feeding[]; cursor: string | null; oldest: string | null };
type HistoryData = InfiniteData<Page, string | null>;

export type HistoryRowView = {
  key: string; // operation_id
  time: string;
  items: { childId: string; name: string; color: DashboardChild['color']; detail: string }[];
  recorder: string;
};

// counts: 「あお 3回・もも 4回」。その日の記録を読み終わっていなければ null
export type HistorySectionView = { key: string; title: string; counts: string | null; data: HistoryRowView[] };

export type ChildFilterView = { id: string | null; name: string; color: DashboardChild['color'] | null };

const detail = (feeding: Feeding) =>
  hasAmount(feeding.kind) && feeding.amount_ml !== null ? `${KIND_LABELS[feeding.kind]} ${feeding.amount_ml}ml` : KIND_LABELS[feeding.kind];

// 読み込んだページの中の記録を書き換える(保存・削除を、応答を待たずに出す)。
// 取得中の一覧は止める(遅れて届いた古い一覧で、書き換えが戻らないように)
async function patchFeedings(queryClient: QueryClient, update: (feeding: Feeding) => Feeding | null) {
  await queryClient.cancelQueries({ queryKey: historyKeys.all });
  queryClient.setQueryData<HistoryData>(historyKeys.all, (data) =>
    data && {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        feedings: page.feedings.flatMap((feeding) => update(feeding) ?? []),
      })),
    },
  );
}

function saveError(error: unknown): string {
  if (isApiError(error, 'validation_failed') && error.details.fed_at) {
    return `その時刻には記録できません。未来や、1年より前は選べません。`;
  }
  if (isApiError(error, 'not_found')) return 'この記録は、家族の誰かが削除しました。';
  return errorMessage(error);
}

// 履歴(ui-brief.md 5.3, F-VIEW-3, F-VIEW-4, F-FEED-8)。日付ごとの一覧と、1回ごとの修正・削除
export const useHistory = () => {
  const queryClient = useQueryClient();
  const focused = useIsFocused();
  const dashboard = useDashboard(false); // 子どもの名前・色と、量の候補、時計のずれ
  const family = useFamily(); // 日付の区切り(家族のタイムゾーン)
  const timeZone = family.data?.time_zone ?? deviceTimeZone();
  const offset = dashboard.data?.offset ?? 0;
  const [editing, setEditing] = useState<{ operationId: string; session: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<number | null>(null); // 「記録を追加」を開いた時刻(開くたびに作り直す)
  const [filter, setFilter] = useState<string | null>(null); // 絞り込む子ども(null は「すべて」)

  const query = useInfiniteQuery({
    queryKey: historyKeys.all,
    queryFn: async ({ pageParam }): Promise<Page> => {
      const page = await api.getFeedings(requireToken(queryClient), pageParam);
      return { ...page, oldest: page.feedings.at(-1)?.fed_at ?? null };
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.cursor ?? undefined,
  });

  // 他のタブから戻ったら取り直す(パートナーの記録や、ホームで直した内容を出す)。開いた直後は取得中なので除く
  const { refetch } = query;
  const wasFocused = useRef(focused);
  useEffect(() => {
    if (focused && !wasFocused.current) refetch();
    wasFocused.current = focused;
  }, [focused, refetch]);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: historyKeys.all }),
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);

  const save = useMutation({
    mutationFn: (changes: { id: string; body: Parameters<typeof api.updateFeeding>[2] }[]) => {
      const token = requireToken(queryClient);
      return Promise.all(changes.map(({ id, body }) => api.updateFeeding(token, id, body)));
    },
    onError: (failure) => setError(saveError(failure)),
    onSettled: refresh,
  });

  const removeOne = useMutation({
    mutationFn: (feedingId: string) => api.deleteFeeding(requireToken(queryClient), feedingId),
    onError: (failure) => setError(errorMessage(failure)),
    onSettled: refresh,
  });

  const remove = useMutation({
    mutationFn: (operationId: string) => api.undoOperation(requireToken(queryClient), operationId),
    onError: (failure) => setError(errorMessage(failure)),
    onSettled: refresh,
  });

  const feedings = query.data?.pages.flatMap((page) => page.feedings) ?? [];
  const children = dashboard.data?.dashboard.children ?? [];
  const childById = new Map(children.map((child) => [child.id, child]));
  const sortedChildren = [...children].sort((a, b) => a.position - b.position);
  // 選んでいた子が削除されたら、「すべて」に戻す
  const selectedChild = filter !== null && childById.has(filter) ? filter : null;
  // 開いたときの「いま」を、時刻を選べる上限にする
  const now = new Date(useNow(offset, `${editing?.session}:${adding}`));
  const sections = groupHistory(feedings, timeZone);
  // 続きがあれば、最後に読んだページの一番古い記録の日は、途中までしか読んでいない(その日より新しい日だけ数えられる)
  const lastOldest = query.data?.pages.at(-1)?.oldest ?? null;
  const cutDay = query.hasNextPage && lastOldest ? dayKey(lastOldest, timeZone) : null;

  const status: 'loading' | 'error' | 'ready' =
    query.data && dashboard.data ? 'ready' : query.isError || dashboard.isError ? 'error' : 'loading';

  const editingFeedings = editing ? feedings.filter((feeding) => feeding.operation_id === editing.operationId) : [];

  const onSaveEditor = async (edits: Record<string, FeedingEdit>, fedAt: string | null) => {
    setEditing(null);
    setError(null);
    // 変えた記録だけを送る。時刻は、同じ操作(「全員」)の記録すべてに同じ時刻を送る(design.md 3.3)
    const changes = editingFeedings.flatMap((feeding) => {
      const edit = edits[feeding.id];
      const body: Parameters<typeof api.updateFeeding>[2] = {};
      if (edit && edit.kind !== feeding.kind) body.kind = edit.kind;
      if (edit && edit.amount_ml !== undefined && edit.amount_ml !== feeding.amount_ml) body.amount_ml = edit.amount_ml;
      if (fedAt) body.fed_at = fedAt;
      return Object.keys(body).length > 0 ? [{ id: feeding.id, body }] : [];
    });
    if (changes.length === 0) return;
    const byId = new Map(changes.map((change) => [change.id, change.body]));
    await patchFeedings(queryClient, (feeding) => {
      const body = byId.get(feeding.id);
      if (!body) return feeding;
      const kind = body.kind ?? feeding.kind;
      return {
        ...feeding,
        kind,
        amount_ml: kind === 'breast' ? null : body.amount_ml !== undefined ? body.amount_ml : feeding.amount_ml,
        fed_at: body.fed_at ?? feeding.fed_at,
      };
    });
    save.mutate(changes);
  };

  const onDelete = async () => {
    if (!editing) return;
    const { operationId } = editing;
    const names = editingFeedings.map((feeding) => childById.get(feeding.child_id)?.name).filter(Boolean);
    const ok = await confirm({
      title: 'この記録を削除しますか？',
      message: names.length > 1 ? `${names.join('と')}の記録を、まとめて削除します。` : undefined,
      confirmLabel: '削除する',
      destructive: true,
    });
    if (!ok) return;
    setEditing(null);
    setError(null);
    await patchFeedings(queryClient, (feeding) => (feeding.operation_id === operationId ? null : feeding));
    remove.mutate(operationId);
  };

  // 「全員」の記録のうち、1人分だけ消す(1人は飲まなかった、など。F-FEED-8)。残りの子の入力は、開いたまま続けられる
  const onDeleteItem = async (feedingId: string) => {
    const target = editingFeedings.find((feeding) => feeding.id === feedingId);
    if (!target) return;
    const name = childById.get(target.child_id)?.name ?? '';
    const others = editingFeedings.filter((feeding) => feeding.id !== feedingId).map((feeding) => childById.get(feeding.child_id)?.name).filter(Boolean);
    const ok = await confirm({
      title: `${name}の記録を削除しますか？`,
      message: others.length > 0 ? `${others.join('と')}の記録は残ります。` : undefined,
      confirmLabel: '削除する',
      destructive: true,
    });
    if (!ok) return;
    setError(null);
    await patchFeedings(queryClient, (feeding) => (feeding.id === feedingId ? null : feeding));
    removeOne.mutate(feedingId);
  };

  // 後追いの記録が届いた。一覧に足し、続けて種類・量・時刻を直せるよう、入力を開く
  const onCreated = async (result: FeedingResult) => {
    setAdding(null);
    await queryClient.cancelQueries({ queryKey: historyKeys.all });
    queryClient.setQueryData<HistoryData>(historyKeys.all, (data) => {
      if (!data) return data;
      const created = new Set(result.feedings.map((feeding) => feeding.id));
      const [first, ...rest] = data.pages;
      const feedings = [...result.feedings, ...first.feedings.filter((feeding) => !created.has(feeding.id))].sort(
        (a, b) => b.fed_at.localeCompare(a.fed_at) || b.id.localeCompare(a.id),
      );
      return { ...data, pages: [{ ...first, feedings }, ...rest] };
    });
    setError(
      result.warnings.length > 0
        ? result.warnings
            .map((warning) => `${childById.get(warning.child_id)?.name ?? ''}: ${duplicateMessage(warning.by.name, warning.seconds_ago)}`)
            .join('\n')
        : null,
    );
    setEditing({ operationId: result.operation_id, session: Date.now() });
    refresh();
  };

  return {
    status,
    onRetry: () => Promise.all([query.refetch(), dashboard.refetch()]),
    // 絞り込んだら、その子の記録だけを出す(「全員」の行も、その子の分だけ)。記録のない日は出さない
    sections: sections.flatMap<HistorySectionView>((section) => {
      const data = section.rows.flatMap<HistoryRowView>((row) => {
        const items = row.feedings
          .map((feeding) => ({ feeding, child: childById.get(feeding.child_id) }))
          .filter((pair): pair is { feeding: Feeding; child: DashboardChild } => pair.child !== undefined)
          .filter(({ child }) => selectedChild === null || child.id === selectedChild)
          .sort((a, b) => a.child.position - b.child.position)
          .map(({ feeding, child }) => ({ childId: child.id, name: child.name, color: child.color, detail: detail(feeding) }));
        if (items.length === 0) return [];
        return [{ key: row.operationId, time: timeLabel(row.fedAt, timeZone), items, recorder: recorderLabel(row.feedings[0].recorded_by) }];
      });
      if (data.length === 0) return [];
      return [{ key: section.key, title: dayLabel(section.key, now, timeZone), counts: dayCounts(section), data }];
    }),
    // 子どもが2人以上のときだけ、絞り込みを出す
    filters:
      sortedChildren.length >= 2
        ? [
            { id: null, name: 'すべて', color: null },
            ...sortedChildren.map<ChildFilterView>((child) => ({ id: child.id, name: child.name, color: child.color })),
          ]
        : null,
    selectedChild,
    onSelectChild: setFilter,
    refreshing: query.isRefetching && !query.isFetchingNextPage,
    onRefresh: () => refresh(),
    loadingMore: query.isFetchingNextPage,
    hasMore: query.hasNextPage,
    onLoadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
    },
    error,
    onDismissError: () => setError(null),
    onOpen: (operationId: string) => setEditing({ operationId, session: Date.now() }),
    onAdd: () => setAdding(Date.now()),
    add:
      adding === null
        ? null
        : {
            key: String(adding),
            childOptions: sortedChildren.map((child) => ({ id: child.id, name: child.name, color: child.color })),
            // 最初はだれも選ばない(全員を選んでおくと、外し忘れてほかの子の記録まで増えるため)。
            // 子どもが1人なら、その子。絞り込んでいれば、その子を選んでおく
            initialChildIds: selectedChild !== null ? [selectedChild] : sortedChildren.length === 1 ? [sortedChildren[0].id] : [],
            now,
          },
    onCreated,
    onCloseAdd: () => setAdding(null),
    editor: editorView(),
    onCloseEditor: () => setEditing(null),
    onSaveEditor,
    onDelete,
    onDeleteItem,
  };

  // 子どもごとの、その日の回数。「全員」の記録は、子どもそれぞれに1回と数える。絞り込んでいれば、その子だけ
  function dayCounts(section: (typeof sections)[number]): string | null {
    if (cutDay !== null && section.key <= cutDay) return null;
    const counts = new Map<string, number>();
    for (const feeding of section.rows.flatMap((row) => row.feedings)) {
      counts.set(feeding.child_id, (counts.get(feeding.child_id) ?? 0) + 1);
    }
    return sortedChildren
      .filter((child) => selectedChild === null || child.id === selectedChild)
      .map((child) => `${child.name} ${counts.get(child.id) ?? 0}回`)
      .join('・');
  }

  function editorView() {
    if (!editing) return null;
    const items = editingFeedings
      .map((feeding) => ({ feeding, child: childById.get(feeding.child_id) }))
      .filter((pair): pair is { feeding: Feeding; child: DashboardChild } => pair.child !== undefined)
      .sort((a, b) => a.child.position - b.child.position)
      .map<EditorItem>(({ feeding, child }) => ({
        feedingId: feeding.id,
        childName: child.name,
        color: child.color,
        kind: feeding.kind,
        amountMl: feeding.amount_ml,
        suggestions: child.amount_suggestions,
      }));
    if (items.length === 0) return null;
    return {
      key: `${editing.operationId}:${editing.session}`,
      title: items.length > 1 ? `${timeLabel(editingFeedings[0].fed_at, timeZone)}の記録を直す` : `${items[0].childName}の記録を直す`,
      items,
      time: {
        fedAt: editingFeedings[0].fed_at,
        // 受け付ける範囲の端は、送る間に過ぎないよう少し内側にする
        minimumDate: new Date(now.getTime() - BACKFILL_DAYS * 24 * 60 * 60_000 + 60 * 60_000),
        maximumDate: now,
      },
    };
  }
};
