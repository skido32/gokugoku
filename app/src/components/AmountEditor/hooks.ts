import { useEffect, useRef, useState } from 'react';

import { initialAmount, parseAmount, stepAmount } from '@/lib/amount';
import type { AmountSuggestion, FeedingKind } from '@/lib/api';
import type { FeedingEdit } from '@/lib/home-view';

export type EditorItem = {
  feedingId: string;
  childName: string;
  color: 'blue' | 'pink' | 'green' | 'orange' | 'purple' | 'yellow';
  kind: FeedingKind;
  amountMl: number | null;
  suggestions: Partial<Record<FeedingKind, AmountSuggestion>>;
};

export type Draft = { kind: FeedingKind; amount: number | null; touched: boolean };

// 長押しで続けて増減する。押し続けるほど速くする(design.md 4.12)
const REPEAT_START_MS = 150;
const REPEAT_FAST_MS = 60;
const REPEAT_FAST_AFTER = 8;

// 量・種類の入力(F-FEED-4, F-FEED-13)。複数の子を1画面で直せる
const initialDraft = (item: EditorItem): Draft => ({
  kind: item.kind,
  amount: item.amountMl ?? initialAmount(item.kind, item.suggestions),
  touched: item.amountMl !== null,
});

// fedAt を渡すと、時刻も直せる(履歴。ホームの記録した直後では、時刻は直さない)
export const useAmountEditor = (items: EditorItem[], initialFedAt?: string) => {
  // 触った子の分だけを持つ。開いている間に記録が増えても(ポーリングなど)、残りは今の値から作る
  const [changed, setChanged] = useState<Record<string, Draft>>({});
  const [fedAt, setFedAt] = useState<Date | null>(null);
  const drafts: Record<string, Draft> = Object.fromEntries(items.map((item) => [item.feedingId, changed[item.feedingId] ?? initialDraft(item)]));
  const repeat = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopRepeat = () => {
    if (repeat.current) clearTimeout(repeat.current);
    repeat.current = null;
  };
  useEffect(() => stopRepeat, []);

  const update = (feedingId: string, patch: (draft: Draft) => Partial<Draft>) => {
    const item = items.find((candidate) => candidate.feedingId === feedingId);
    if (!item) return;
    setChanged((current) => {
      const draft = current[feedingId] ?? initialDraft(item);
      return { ...current, [feedingId]: { ...draft, ...patch(draft) } };
    });
  };

  const step = (feedingId: string, direction: 1 | -1) =>
    update(feedingId, (draft) => ({ amount: stepAmount(draft.amount, direction), touched: true }));

  return {
    drafts,
    fedAt: fedAt ?? (initialFedAt ? new Date(initialFedAt) : null),
    onChangeFedAt: setFedAt,
    // 時刻を変えたときだけ返す(変えていなければ送らない)
    changedFedAt: (): string | null => (fedAt && fedAt.toISOString() !== initialFedAt ? fedAt.toISOString() : null),
    // 種類を変えたとき、まだ量を触っていなければ、その種類の前回の量にする
    onChangeKind: (feedingId: string, kind: FeedingKind) => {
      const item = items.find((candidate) => candidate.feedingId === feedingId)!;
      update(feedingId, (draft) => (draft.touched ? { kind } : { kind, amount: initialAmount(kind, item.suggestions) }));
    },
    onStep: step,
    onStartRepeat: (feedingId: string, direction: 1 | -1) => {
      stopRepeat();
      let count = 0;
      const tick = () => {
        step(feedingId, direction);
        count += 1;
        repeat.current = setTimeout(tick, count >= REPEAT_FAST_AFTER ? REPEAT_FAST_MS : REPEAT_START_MS);
      };
      tick();
    },
    onStopRepeat: stopRepeat,
    onChangeText: (feedingId: string, text: string) => update(feedingId, () => ({ amount: parseAmount(text), touched: true })),
    onChoose: (feedingId: string, amount: number) => update(feedingId, () => ({ amount, touched: true })),
    // 送る内容。母乳は量を持たない
    edits: (): Record<string, FeedingEdit> =>
      Object.fromEntries(
        Object.entries(drafts).map(([id, draft]) => [id, { kind: draft.kind, amount_ml: draft.kind === 'breast' ? null : draft.amount }]),
      ),
  };
};
