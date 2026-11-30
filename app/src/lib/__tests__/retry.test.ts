import { ApiError, NetworkError } from '@/lib/api';
import { withRetry } from '@/lib/retry';

const NO_WAIT = [0, 0, 0];

describe('withRetry', () => {
  it('通信の失敗と 5xx は、送り直す', async () => {
    const fn = jest
      .fn()
      .mockRejectedValueOnce(new NetworkError(new TypeError('offline')))
      .mockRejectedValueOnce(new ApiError(503, 'unavailable'))
      .mockResolvedValueOnce('ok');

    await expect(withRetry(fn, NO_WAIT)).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('4xx は、送り直さない', async () => {
    const fn = jest.fn().mockRejectedValue(new ApiError(422, 'validation_failed'));

    await expect(withRetry(fn, NO_WAIT)).rejects.toThrow('422');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('回数を使い切ったら、最後の失敗を返す', async () => {
    const fn = jest.fn().mockRejectedValue(new NetworkError(new TypeError('offline')));

    await expect(withRetry(fn, NO_WAIT)).rejects.toBeInstanceOf(NetworkError);
    expect(fn).toHaveBeenCalledTimes(4);
  });
});
