import { useEffect, useRef, useState } from 'react';

import { msUntilNextMinute } from '@/lib/time';

// サーバーの時刻に合わせた「いま」。分の変わり目ごとに更新する(F-VIEW-2)。
// key が変わったとき(記録した直後、前面に戻ったとき)も、すぐに更新する
export function useNow(offset: number, key?: unknown): number {
  const [deviceNow, setDeviceNow] = useState(() => Date.now());
  const mounted = useRef(false);

  useEffect(() => {
    // 初回は useState の値が新しいので、更新しない
    const immediate = mounted.current ? setTimeout(() => setDeviceNow(Date.now()), 0) : undefined;
    mounted.current = true;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        setDeviceNow(Date.now());
        schedule();
      }, msUntilNextMinute(Date.now() + offset));
    };
    schedule();
    return () => {
      clearTimeout(immediate);
      clearTimeout(timer);
    };
  }, [offset, key]);

  return deviceNow + offset;
}
