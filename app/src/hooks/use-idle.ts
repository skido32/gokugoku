import { useCallback, useEffect, useState } from 'react';

// 操作がないまま timeout が過ぎたら idle。画面を開きっぱなしにしたときに、
// ポーリングで本番の DB(Neon)を起こし続けないため(design.md 4.4)。
// active が true になったとき(アプリが前面に戻った、画面に戻った)も、操作があったものとして数え直す。
// 裏にある間はタイマーも止まり、戻った直後に鳴ることがあるため(design.md 5.3)
export function useIdle(timeout: number, active = true) {
  const [touches, setTouches] = useState(0); // 数え直すたびに増やし、タイマーを作り直す
  const [idle, setIdle] = useState(false);
  const [wasActive, setWasActive] = useState(active);

  if (active !== wasActive) {
    setWasActive(active);
    if (active) {
      setIdle(false);
      setTouches((count) => count + 1);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => setIdle(true), timeout);
    return () => clearTimeout(timer);
  }, [touches, timeout]);

  const touch = useCallback(() => {
    setIdle(false);
    setTouches((count) => count + 1);
  }, []);

  return { idle, touch };
}
