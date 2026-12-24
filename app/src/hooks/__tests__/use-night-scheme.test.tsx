import { act, renderHook } from '@testing-library/react-native';
import { AppState, Appearance, type AppStateStatus } from 'react-native';

import { useNightScheme } from '@/hooks/use-night-scheme';

const at = (hour: number, minute = 0) => new Date(2026, 11, 19, hour, minute);

describe('useNightScheme', () => {
  let setColorScheme: jest.SpyInstance;
  let onAppState: (state: AppStateStatus) => void;

  beforeEach(() => {
    jest.useFakeTimers();
    setColorScheme = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => undefined);
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      onAppState = listener as (state: AppStateStatus) => void;
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const lastScheme = () => setColorScheme.mock.calls.at(-1)?.[0];

  it('夜の時間帯は、アプリ全体をダークにする', async () => {
    jest.setSystemTime(at(22));
    await renderHook(() => useNightScheme(true));
    expect(lastScheme()).toBe('dark');
  });

  it('19時をまたぐと、その場でダークにする', async () => {
    jest.setSystemTime(at(18, 59));
    await renderHook(() => useNightScheme(true));
    expect(lastScheme()).toBe('unspecified');

    await act(() => jest.advanceTimersByTime(60_000 + 100));
    expect(lastScheme()).toBe('dark');
  });

  it('前面に戻ったら、時刻を見直す(裏にある間に朝になった)', async () => {
    jest.setSystemTime(at(5, 0));
    await renderHook(() => useNightScheme(true));
    expect(lastScheme()).toBe('dark');

    jest.setSystemTime(at(7, 30)); // 裏にある間は、タイマーが動かない
    await act(() => onAppState('active'));
    expect(lastScheme()).toBe('unspecified');
  });

  it('設定がオフなら、夜でも端末の設定に合わせる', async () => {
    jest.setSystemTime(at(22));
    const { rerender } = await renderHook(({ enabled }: { enabled: boolean }) => useNightScheme(enabled), { initialProps: { enabled: true } });
    expect(lastScheme()).toBe('dark');

    await rerender({ enabled: false });
    expect(lastScheme()).toBe('unspecified');
  });
});
