import { ApiError, NetworkError } from '@/lib/api';

// 通信の失敗と 5xx だけを再送する(4xx は何度送っても同じ結果になる)
export function isRetryable(error: unknown): boolean {
  return error instanceof NetworkError || (error instanceof ApiError && error.status >= 500);
}

export const RETRY_DELAYS = [1000, 2000, 4000]; // 指数バックオフ。合わせて約7秒

// 失敗したら、間をあけて送り直す(design.md 4.9)。記録は冪等なので、同じ内容で送り直してよい
export async function withRetry<T>(fn: () => Promise<T>, delays: readonly number[] = RETRY_DELAYS): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (!isRetryable(error) || attempt >= delays.length) throw error;
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }
}
