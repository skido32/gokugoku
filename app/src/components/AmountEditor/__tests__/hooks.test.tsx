import { act, renderHook } from '@testing-library/react-native';

import { useAmountEditor, type EditorItem } from '@/components/AmountEditor/hooks';

const item = (overrides: Partial<EditorItem> = {}): EditorItem => ({
  feedingId: 'f1',
  childName: 'あお',
  color: 'blue',
  kind: 'formula',
  amountMl: null,
  suggestions: { formula: { last_ml: 120, frequent_ml: [100, 120] }, mixed: { last_ml: 40, frequent_ml: [40] } },
  ...overrides,
});

async function renderEditor(items: EditorItem[]) {
  return renderHook(() => useAmountEditor(items));
}

describe('useAmountEditor', () => {
  it('最初の値は、同じ種類の前回の量。量があればその量', async () => {
    const { result } = await renderEditor([item(), item({ feedingId: 'f2', amountMl: 90 })]);

    expect(result.current.drafts.f1).toMatchObject({ kind: 'formula', amount: 120 });
    expect(result.current.drafts.f2).toMatchObject({ amount: 90 });
  });

  it('量を触る前に種類を変えると、その種類の前回の量にする。触った後は変えない', async () => {
    const { result } = await renderEditor([item()]);

    await act(() => result.current.onChangeKind('f1', 'mixed'));
    expect(result.current.drafts.f1).toMatchObject({ kind: 'mixed', amount: 40 });

    await act(() => result.current.onStep('f1', 1));
    await act(() => result.current.onChangeKind('f1', 'formula'));
    expect(result.current.drafts.f1).toMatchObject({ kind: 'formula', amount: 50 });
  });

  it('±、テンキー、よく使う量で入れられる', async () => {
    const { result } = await renderEditor([item()]);

    await act(() => result.current.onStep('f1', -1));
    expect(result.current.drafts.f1.amount).toBe(110);
    await act(() => result.current.onChangeText('f1', '125'));
    expect(result.current.drafts.f1.amount).toBe(125);
    await act(() => result.current.onChoose('f1', 100));
    expect(result.current.drafts.f1.amount).toBe(100);
  });

  it('長押しの間は続けて増やし、離すと止まる', async () => {
    jest.useFakeTimers();
    try {
      const { result } = await renderEditor([item()]);

      await act(() => result.current.onStartRepeat('f1', 1));
      await act(() => jest.advanceTimersByTime(150 * 3));
      await act(() => result.current.onStopRepeat());
      const stopped = result.current.drafts.f1.amount;
      await act(() => jest.advanceTimersByTime(1000));

      expect(stopped).toBe(160);
      expect(result.current.drafts.f1.amount).toBe(160);
    } finally {
      jest.useRealTimers();
    }
  });

  it('送る内容: 母乳は量を空にする', async () => {
    const { result } = await renderEditor([item(), item({ feedingId: 'f2' })]);

    await act(() => result.current.onChangeKind('f2', 'breast'));

    expect(result.current.edits()).toEqual({
      f1: { kind: 'formula', amount_ml: 120 },
      f2: { kind: 'breast', amount_ml: null },
    });
  });
});

describe('useAmountEditor(開いている間に記録が増えたとき)', () => {
  it('増えた子の欄も、今の値で出す', async () => {
    const { result, rerender } = await renderHook(({ items }: { items: EditorItem[] }) => useAmountEditor(items), {
      initialProps: { items: [item()] },
    });

    await rerender({ items: [item(), item({ feedingId: 'f2', kind: 'mixed' })] });

    expect(result.current.drafts.f2).toMatchObject({ kind: 'mixed', amount: 40 });
  });
});

describe('useAmountEditor(時刻)', () => {
  const ITEM = {
    feedingId: 'f1',
    childName: 'あお',
    color: 'blue' as const,
    kind: 'formula' as const,
    amountMl: 100,
    suggestions: {},
  };

  it('時刻を変えたときだけ返す', async () => {
    const fedAt = '2026-12-01T03:00:00.000Z';
    const { result } = await renderHook(() => useAmountEditor([ITEM], fedAt));

    expect(result.current.fedAt?.toISOString()).toBe(fedAt);
    expect(result.current.changedFedAt()).toBeNull();

    await act(() => result.current.onChangeFedAt(new Date('2026-12-01T02:30:00.000Z')));

    expect(result.current.changedFedAt()).toBe('2026-12-01T02:30:00.000Z');
  });

  it('時刻を渡さなければ、時刻は扱わない(ホーム)', async () => {
    const { result } = await renderHook(() => useAmountEditor([ITEM]));

    expect(result.current.fedAt).toBeNull();
    expect(result.current.changedFedAt()).toBeNull();
  });
});
