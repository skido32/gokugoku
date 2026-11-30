import { useCallback, useEffect, useState } from 'react';

// 操作がないまま timeout が過ぎたら idle。画面を開きっぱなしにしたときに、
// ポーリングで本番の DB(Neon)を起こし続けないため(design.md 4.4)
export function useIdle(timeout: number) {
  const [lastTouch, setLastTouch] = useState(() => Date.now());
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIdle(true), timeout);
    return () => clearTimeout(timer);
  }, [lastTouch, timeout]);

  const touch = useCallback(() => {
    setIdle(false);
    setLastTouch(Date.now());
  }, []);

  return { idle, touch };
}
