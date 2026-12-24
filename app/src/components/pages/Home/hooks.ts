import * as Haptics from 'expo-haptics';

import type { EditorItem } from '@/components/AmountEditor';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { useAppActive } from '@/hooks/use-app-active';
import { useDeviceSettings } from '@/hooks/use-device-settings';
import { useFamily } from '@/hooks/use-family';
import { POLL_INTERVAL, useDashboard } from '@/hooks/use-dashboard';
import { useFeed } from '@/hooks/use-feed';
import { useIdle } from '@/hooks/use-idle';
import { useNow } from '@/hooks/use-now';
import { useSession } from '@/hooks/use-session';
import { NetworkError, type DashboardChild, type DuplicateWarning, type Feeding, type FeedingKind } from '@/lib/api';
import { duplicateMessage, hasAmount, KIND_LABELS, recorderLabel } from '@/lib/feeding';
import { groupRows, lastFeedings, mergeFeedings, type FeedingEdit, type SendStatus } from '@/lib/home-view';
import { clockLabel, elapsedLabel } from '@/lib/time';

export const RECORDED_BAR_MS = 5_000; // 「記録しました」を出す時間(F-FEED-11)
export const COOLDOWN_MS = 3_000; // 押したボタンを押せなくする時間(F-FEED-7)
export const IDLE_TIMEOUT_MS = 5 * 60_000; // 操作がなければ、ポーリングを止める(design.md 4.4)

export type Layout = 'one' | 'two' | 'many';

export type ChildView = {
  id: string;
  name: string;
  color: DashboardChild['color'];
  elapsed: string | null; // 記録がなければ null(「記録なし」)
  lastTime: string | null;
  lastDetail: string | null; // 「ミルク 120ml」
  lastKey: string | null; // 前回の記録が変わったら、表示を入れ替える動きを付ける(送る前後で同じ)
  cooling: boolean;
};

export type RowView = {
  key: string;
  time: string;
  items: { childId: string; name: string; color: DashboardChild['color']; detail: string }[];
  recorder: string;
  status: SendStatus;
  clientRequestId: string | null;
};

export type RecordedBarView = {
  title: string;
  kinds: { name: string; kind: string }[]; // 複数の子を記録したときの、子ごとの種類
  selectedKind: FeedingKind | null; // 1人のとき
  canChangeKind: boolean; // 応答が届くまでは変えられない
  canEdit: boolean;
  editLabel: string; // 1人は「量を入れる」、複数は「直す」
  warnings: string[];
};

const detail = (feeding: Pick<Feeding, 'kind' | 'amount_ml'>) =>
  hasAmount(feeding.kind) && feeding.amount_ml !== null ? `${KIND_LABELS[feeding.kind]} ${feeding.amount_ml}ml` : KIND_LABELS[feeding.kind];

const togetherLabel = (count: number) => (count === 2 ? 'ふたり' : 'みんな');

// 「パパ・ママで共有中」。2人なら呼び名、3人以上(または呼び名がない人がいる)なら人数。1人なら出さない
export function sharingLabel(members: { user: { name: string | null } }[]): string | null {
  if (members.length < 2) return null;
  const names = members.map((member) => member.user.name);
  if (members.length === 2 && names.every((name) => name)) return `${names.join('・')}で共有中`;
  return `${members.length}人で共有中`;
}

// ホーム(ui-brief.md 5.1)。子どもごとの経過時間と記録ボタン、「全員」ボタン、直近24時間の記録
export const useHome = () => {
  const { me } = useSession();
  const appActive = useAppActive();
  const focused = useIsFocused();
  const visible = appActive && focused;
  const { idle, touch } = useIdle(IDLE_TIMEOUT_MS, visible);
  const polling = visible && !idle;
  const query = useDashboard(polling);
  const offset = query.data?.offset ?? 0;
  const { overlay, error, clearError, observe, feed, resend, undo, edit } = useFeed({ offset });
  const [recorded, setRecorded] = useState<{ clientRequestId: string; warnings: DuplicateWarning[] } | null>(null);
  const [cooling, setCooling] = useState<ReadonlySet<string>>(new Set());
  // 量・種類の入力を開いている操作。開くたびに番号を変え、入力を作り直す
  const [editing, setEditing] = useState<{ clientRequestId: string; session: number } | null>(null);
  const now = useNow(offset, `${polling}:${overlay.feeds.length}`);
  const { settings } = useDeviceSettings();
  // 家族のメンバー(「共有中」の表示だけに使う。取れなくてもホームは出す)
  const family = useFamily();

  // 操作に戻った・前面に戻ったら、すぐに取り直す(止めていた間の変化を出す)
  const { refetch, dataUpdatedAt } = query;
  useEffect(() => {
    if (polling && dataUpdatedAt > 0 && Date.now() - dataUpdatedAt > POLL_INTERVAL) refetch();
  }, [polling, dataUpdatedAt, refetch]);

  // 取り直しが成功したら(つながったら)、未送信の記録を自動で送り直す(design.md 4.9)
  const unsentIds = overlay.feeds
    .filter((item) => item.status === 'unsent')
    .map((item) => item.clientRequestId)
    .join(',');
  const handledUpdate = useRef(dataUpdatedAt);
  useEffect(() => {
    if (dataUpdatedAt === handledUpdate.current) return;
    handledUpdate.current = dataUpdatedAt;
    unsentIds.split(',').filter(Boolean).forEach(resend);
  }, [dataUpdatedAt, unsentIds, resend]);

  // 押した記録がポーリングに現れたら、以後はサーバーの内容に従う(履歴で削除されたら、ホームからも消す)
  const polled = query.data?.dashboard;
  useEffect(() => {
    if (polled) observe(polled);
  }, [polled, observe]);

  // 取り直しが通信の失敗で止まっている間は、ホームの上に知らせる(端末の通信状態ではなく、API に届くかで決める)
  const offline = query.failureReason instanceof NetworkError;

  // 「記録しました」は5秒で消す。重複の知らせが届いたら、読めるよう数え直す
  useEffect(() => {
    if (!recorded) return;
    const timer = setTimeout(() => setRecorded(null), RECORDED_BAR_MS);
    return () => clearTimeout(timer);
  }, [recorded]);

  const dashboard = query.data?.dashboard;
  if (!dashboard || !me) {
    return { status: query.isError ? ('error' as const) : ('loading' as const), onRetry: () => refetch() };
  }

  const children = [...dashboard.children].sort((a, b) => a.position - b.position);
  const childById = new Map(children.map((child) => [child.id, child]));
  const entries = mergeFeedings(dashboard, overlay, me.user);
  const latest = lastFeedings(dashboard, entries, overlay);

  const startCooldown = (key: string) => {
    setCooling((current) => new Set(current).add(key));
    setTimeout(
      () =>
        setCooling((current) => {
          const next = new Set(current);
          next.delete(key);
          return next;
        }),
      COOLDOWN_MS,
    );
  };

  const record = (childIds: string[], cooldownKey: string) => {
    if (cooling.has(cooldownKey)) return;
    touch();
    clearError();
    startCooldown(cooldownKey);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    const { clientRequestId, result } = feed(childIds);
    setRecorded({ clientRequestId, warnings: [] });
    result.then((value) => {
      if (value && value.warnings.length > 0) {
        setRecorded((current) => (current?.clientRequestId === clientRequestId ? { clientRequestId, warnings: value.warnings } : current));
        return; // 重複の知らせを読めるよう、量の入力は自動では開かない
      }
      // 端末の設定で、記録が届いたら量の入力を開く(F-FEED-12)。
      // 他の入力を開いていれば、そちらを優先する。帯は残し、閉じた後も取り消せるようにする
      if (value && settings.autoOpenEditor) {
        setEditing((current) => current ?? { clientRequestId, session: Date.now() });
      }
    });
  };

  const recordedFeed = recorded && overlay.feeds.find((item) => item.clientRequestId === recorded.clientRequestId);
  const recordedEntries = recorded
    ? entries
        .filter((entry) => entry.clientRequestId === recorded.clientRequestId)
        .sort((a, b) => (childById.get(a.child_id)?.position ?? 0) - (childById.get(b.child_id)?.position ?? 0))
    : [];

  const sharing = family.data ? sharingLabel(family.data.members) : null;

  return {
    status: 'ready' as const,
    familyName: me.family?.name ?? '',
    sharing,
    offline: offline ? { pending: unsentIds !== '' } : null,
    // 止めた後のパートナーの記録は出ないので、そのことを知らせる。家族が1人なら取り込むものがなく、
    // 通信できない間は、そちらの知らせを出す(design.md 4.4)
    idle: visible && idle && sharing && !offline ? { since: clockLabel(new Date(dataUpdatedAt).toISOString(), now) } : null,
    onShowAll: () => router.navigate('/history'), // 「すべて見る」で履歴のタブへ
    layout: (children.length === 1 ? 'one' : children.length === 2 ? 'two' : 'many') as Layout,
    childViews: children.map<ChildView>((child) => {
      const last = latest[child.id];
      return {
        id: child.id,
        name: child.name,
        color: child.color,
        elapsed: last ? elapsedLabel(last.fed_at, now) : null,
        lastTime: last ? clockLabel(last.fed_at, now) : null,
        lastDetail: last ? detail(last) : null,
        lastKey: last ? (('clientRequestId' in last && last.clientRequestId) || last.id) : null,
        cooling: cooling.has(child.id),
      };
    }),
    allButton:
      children.length >= 2 ? { label: `${togetherLabel(children.length)}に授乳`, cooling: cooling.has('all') } : null,
    rows: groupRows(entries).map<RowView>((row) => ({
      key: row.key,
      time: clockLabel(row.fedAt, now),
      items: row.items
        .filter((item) => childById.has(item.childId))
        .sort((a, b) => childById.get(a.childId)!.position - childById.get(b.childId)!.position)
        .map((item) => {
          const child = childById.get(item.childId)!;
          return { childId: child.id, name: child.name, color: child.color, detail: detail({ kind: item.kind, amount_ml: item.amountMl }) };
        }),
      recorder: recorderLabel(row.recorder),
      status: row.status,
      clientRequestId: row.clientRequestId,
    })),
    recordedBar:
      recorded && recordedFeed && recordedEntries.length > 0
        ? ({
            title: recordedEntries.length > 1 ? `${togetherLabel(recordedEntries.length)}に記録しました` : '記録しました',
            kinds:
              recordedEntries.length > 1
                ? recordedEntries.map((entry) => ({ name: childById.get(entry.child_id)?.name ?? '', kind: KIND_LABELS[entry.kind] }))
                : [],
            selectedKind: recordedEntries.length === 1 ? recordedEntries[0].kind : null,
            canChangeKind: recordedEntries.length === 1 && recordedFeed.result !== null,
            canEdit: recordedFeed.result !== null,
            editLabel: recordedEntries.length > 1 ? '直す' : '量を入れる',
            warnings: recorded.warnings.map((warning) => {
              const name = childById.get(warning.child_id)?.name;
              const message = duplicateMessage(warning.by.name, warning.seconds_ago);
              return recordedEntries.length > 1 && name ? `${name}: ${message}` : message;
            }),
          } satisfies RecordedBarView)
        : null,
    error,
    onDismissError: clearError,
    onTouch: touch,
    onFeed: (childId: string) => record([childId], childId),
    onFeedAll: () => record(children.map((child) => child.id), 'all'),
    onChangeKind: (kind: FeedingKind) => {
      if (!recorded) return;
      edit(recorded.clientRequestId, Object.fromEntries(recordedEntries.map((entry) => [entry.id, { kind }])));
      setRecorded({ ...recorded }); // 5秒を数え直す
    },
    onUndo: () => {
      if (!recorded) return;
      undo(recorded.clientRequestId);
      setRecorded(null);
    },
    onResend: resend,
    onOpenEditor: () => {
      if (!recorded || !recordedFeed?.result) return;
      setEditing({ clientRequestId: recorded.clientRequestId, session: Date.now() });
      setRecorded(null);
    },
    editor: editorView(),
    onCloseEditor: () => setEditing(null),
    onSaveEditor: (edits: Record<string, FeedingEdit>) => {
      if (!editing) return;
      edit(editing.clientRequestId, edits);
      setEditing(null);
    },
  };

  // 量・種類の入力に出す、子ごとの今の値(仮の記録ではなく、応答の届いた記録だけ)
  function editorView(): { key: string; title: string; items: EditorItem[] } | null {
    if (!editing) return null;
    const items = entries
      .filter((entry) => entry.clientRequestId === editing.clientRequestId && entry.status === 'sent')
      .map((entry) => ({ entry, child: childById.get(entry.child_id) }))
      .filter((pair): pair is { entry: (typeof entries)[number]; child: DashboardChild } => pair.child !== undefined)
      .sort((a, b) => a.child.position - b.child.position)
      .map<EditorItem>(({ entry, child }) => ({
        feedingId: entry.id,
        childName: child.name,
        color: child.color,
        kind: entry.kind,
        amountMl: entry.amount_ml,
        suggestions: child.amount_suggestions,
      }));
    if (items.length === 0) return null;
    return {
      key: `${editing.clientRequestId}:${editing.session}`,
      title: items.length > 1 ? `${togetherLabel(items.length)}の記録を直す` : `${items[0].childName}の量と種類`,
      items,
    };
  }
};
