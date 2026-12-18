import type { Dashboard, Feeding, FeedingKind, FeedingResult } from '@/lib/api';

// ホームに出す記録を、サーバーの内容(ポーリング)と、この端末の操作を重ねて作る(design.md 4.4, 4.9)。
// ポーリングの応答が操作より先に届いても、押した記録が消えたり、取り消した記録が戻ったりしないようにする

export type SendStatus = 'sending' | 'unsent' | 'sent';

// この端末で押した記録。応答が届くまでは仮の記録として出す
export type LocalFeed = {
  clientRequestId: string;
  childIds: string[];
  fedAt: string;
  status: SendStatus;
  result: FeedingResult | null;
  seen: boolean; // ポーリングに一度現れた。以後はサーバーの内容に従い、重ねない(削除・24時間を過ぎた記録を戻さない)
};

export type Overlay = {
  feeds: LocalFeed[];
  undone: ReadonlySet<string>; // 取り消した操作(clientRequestId)
  edits: Readonly<Record<string, FeedingEdit>>; // 直した記録(feeding id → 新しい種類・量)
};

export type FeedingEdit = { kind: FeedingKind; amount_ml?: number | null }; // amount_ml を省くと、量は変えない

export type FeedEntry = Feeding & { status: SendStatus; clientRequestId: string | null };

export const emptyOverlay: Overlay = { feeds: [], undone: new Set(), edits: {} };

// ポーリングに現れた記録に印を付ける。変わらなければ、同じ overlay を返す(再描画しない)
export function markSeen(overlay: Overlay, dashboard: Dashboard): Overlay {
  const polled = new Set(dashboard.recent_feedings.map((feeding) => feeding.id));
  const appeared = (feed: LocalFeed) => !feed.seen && !!feed.result?.feedings.some((feeding) => polled.has(feeding.id));
  if (!overlay.feeds.some(appeared)) return overlay;
  return { ...overlay, feeds: overlay.feeds.map((feed) => (appeared(feed) ? { ...feed, seen: true } : feed)) };
}

export function mergeFeedings(dashboard: Dashboard, overlay: Overlay, me: { id: string; name: string | null }): FeedEntry[] {
  const undoneOperations = new Set(
    overlay.feeds.filter((feed) => overlay.undone.has(feed.clientRequestId) && feed.result).map((feed) => feed.result!.operation_id),
  );
  const local = new Map(overlay.feeds.filter((feed) => feed.result).map((feed) => [feed.result!.operation_id, feed]));
  const kindOf = new Map(dashboard.children.map((child) => [child.id, child.default_feeding_kind]));

  const entries: FeedEntry[] = dashboard.recent_feedings.map((feeding) => ({
    ...feeding,
    status: 'sent',
    clientRequestId: local.get(feeding.operation_id)?.clientRequestId ?? null,
  }));
  const known = new Set(entries.map((entry) => entry.id));

  for (const feed of overlay.feeds) {
    if (overlay.undone.has(feed.clientRequestId)) continue;
    if (feed.result) {
      if (feed.seen) continue;
      // 応答は届いたが、まだポーリングに現れていない記録
      for (const feeding of feed.result.feedings) {
        if (!known.has(feeding.id)) entries.push({ ...feeding, status: 'sent', clientRequestId: feed.clientRequestId });
      }
    } else {
      // 送信中・未送信の仮の記録。種類は、その子の「いつもの種類」
      for (const childId of feed.childIds) {
        if (!kindOf.has(childId)) continue; // 削除された子
        entries.push({
          id: `local:${feed.clientRequestId}:${childId}`,
          operation_id: `local:${feed.clientRequestId}`,
          child_id: childId,
          fed_at: feed.fedAt,
          kind: kindOf.get(childId)!,
          amount_ml: null,
          deleted: false,
          recorded_by: { id: me.id, name: me.name },
          status: feed.status,
          clientRequestId: feed.clientRequestId,
        });
      }
    }
  }

  return entries
    .filter((entry) => !undoneOperations.has(entry.operation_id))
    .map((entry) => {
      const edit = overlay.edits[entry.id];
      if (edit === undefined) return entry;
      const amount = edit.amount_ml === undefined ? entry.amount_ml : edit.amount_ml;
      return { ...entry, kind: edit.kind, amount_ml: edit.kind === 'breast' ? null : amount };
    })
    .sort((a, b) => Date.parse(b.fed_at) - Date.parse(a.fed_at) || b.id.localeCompare(a.id));
}

// 子どもごとの前回の記録。直近24時間になければ、サーバーの last_feeding(それより前の記録)を使う
export function lastFeedings(dashboard: Dashboard, entries: FeedEntry[], overlay: Overlay): Record<string, FeedEntry | Feeding | null> {
  const undoneOperations = new Set(
    overlay.feeds.filter((feed) => overlay.undone.has(feed.clientRequestId) && feed.result).map((feed) => feed.result!.operation_id),
  );
  return Object.fromEntries(
    dashboard.children.map((child) => {
      const recent = entries.find((entry) => entry.child_id === child.id);
      const fallback = child.last_feeding && !undoneOperations.has(child.last_feeding.operation_id) ? child.last_feeding : null;
      return [child.id, recent ?? fallback];
    }),
  );
}

// 同じ操作(「全員」)の記録を1行にまとめる
export type FeedRow = {
  key: string;
  fedAt: string;
  status: SendStatus;
  clientRequestId: string | null;
  recorder: { name: string | null } | null;
  items: { childId: string; kind: FeedingKind; amountMl: number | null }[];
};

export function groupRows(entries: FeedEntry[]): FeedRow[] {
  const rows = new Map<string, FeedRow>();
  for (const entry of entries) {
    const row = rows.get(entry.operation_id);
    const item = { childId: entry.child_id, kind: entry.kind, amountMl: entry.amount_ml };
    if (row) {
      row.items.push(item);
    } else {
      rows.set(entry.operation_id, {
        // 端末で押した記録は、送る前後で同じキーにする(送り終えた瞬間に、行が出し直しにならないように)
        key: entry.clientRequestId ?? entry.operation_id,
        fedAt: entry.fed_at,
        status: entry.status,
        clientRequestId: entry.clientRequestId,
        recorder: entry.recorded_by,
        items: [item],
      });
    }
  }
  return [...rows.values()];
}
