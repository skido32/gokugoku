import { NetworkError, isApiError } from '@/lib/api';

// 画面に出す、共通のエラーの文言。項目ごとの誤り(validation_failed など)は、各画面で扱う
export function errorMessage(error: unknown): string {
  if (error instanceof NetworkError) return '通信できませんでした。電波の良いところで、もう一度お試しください。';
  if (isApiError(error, 'rate_limited')) return '試した回数が多すぎます。しばらく時間をおいて、もう一度お試しください。';
  return 'うまくいきませんでした。もう一度お試しください。';
}
