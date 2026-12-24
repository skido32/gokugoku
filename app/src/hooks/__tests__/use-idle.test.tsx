import { act, renderHook } from '@testing-library/react-native';

import { useIdle } from '@/hooks/use-idle';

const TIMEOUT = 5 * 60_000;

describe('useIdle', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('操作がないまま時間が過ぎたら idle。操作すると数え直す', async () => {
    const { result } = await renderHook(() => useIdle(TIMEOUT));

    await act(() => jest.advanceTimersByTime(TIMEOUT - 1));
    expect(result.current.idle).toBe(false);
    await act(() => result.current.touch());
    await act(() => jest.advanceTimersByTime(TIMEOUT - 1));
    expect(result.current.idle).toBe(false);
    await act(() => jest.advanceTimersByTime(1));
    expect(result.current.idle).toBe(true);
  });

  it('裏にある間に時間が過ぎても、戻ったら(active が true になったら)idle を解いて数え直す', async () => {
    const { result, rerender } = await renderHook(({ active }: { active: boolean }) => useIdle(TIMEOUT, active), { initialProps: { active: true } });

    await act(() => jest.advanceTimersByTime(60_000));
    await rerender({ active: false });
    await act(() => jest.advanceTimersByTime(TIMEOUT)); // 戻った直後に、遅れていたタイマーが鳴った
    expect(result.current.idle).toBe(true);

    await rerender({ active: true });
    expect(result.current.idle).toBe(false);
    await act(() => jest.advanceTimersByTime(TIMEOUT - 1));
    expect(result.current.idle).toBe(false);
    await act(() => jest.advanceTimersByTime(1));
    expect(result.current.idle).toBe(true);
  });
});
