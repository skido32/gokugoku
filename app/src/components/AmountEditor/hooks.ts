import { useEffect, useRef, useState } from 'react';

import { parseAmount, stepAmount } from '@/lib/amount';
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

export type Draft = { kind: FeedingKind; amount: number | null };

// 長押しで続けて増減する。押し続けるほど速くする(design.md 4.12)
const REPEAT_START_MS = 150;
const REPEAT_FAST_MS = 60;
const REPEAT_FAST_AFTER = 8;

// 量・種類の入力(F-FEED-4, F-FEED-13)。複数の子を1画面で直せる。
// 量は、記録にある量から始める(なければ空)。前回の量を最初から入れると、自分で入れた値と見分けられず、
// 時刻や種類だけ直したときにも保存されてしまうため。前回の量は「よく使う量」に印を付けて出す
const initialDraft = (item: EditorItem): Draft => ({ kind: item.kind, amount: item.amountMl });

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
    update(feedingId, (draft) => ({ amount: stepAmount(draft.amount, direction) }));

  return {
    drafts,
    fedAt: fedAt ?? (initialFedAt ? new Date(initialFedAt) : null),
    onChangeFedAt: setFedAt,
    // 時刻を変えたときだけ返す(変えていなければ送らない)
    changedFedAt: (): string | null => (fedAt && fedAt.toISOString() !== initialFedAt ? fedAt.toISOString() : null),
    onChangeKind: (feedingId: string, kind: FeedingKind) => update(feedingId, () => ({ kind })),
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
    onChangeText: (feedingId: string, text: string) => update(feedingId, () => ({ amount: parseAmount(text) })),
    onChoose: (feedingId: string, amount: number) => update(feedingId, () => ({ amount })),
    // 送る内容。母乳は量を持たない
    edits: (): Record<string, FeedingEdit> =>
      Object.fromEntries(
        Object.entries(drafts).map(([id, draft]) => [id, { kind: draft.kind, amount_ml: draft.kind === 'breast' ? null : draft.amount }]),
      ),
  };
};
