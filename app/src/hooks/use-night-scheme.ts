import { useEffect, useState } from 'react';
import { AppState, Appearance } from 'react-native';

import { isNight, nextSwitch } from '@/lib/night';

// 夜の時間帯は、端末がライトでもアプリ全体を夜の配色にする(design.md 5.3)。
// それ以外は端末の設定に戻すので、「端末がダーク、または夜」なら夜になる。
// Appearance で切り替えるのは、確認のダイアログやキーボードなど、OS が描く部品もそろえるため。
// 19時・6時をまたいだときと、前面に戻ったときに決め直す(裏にある間は、タイマーが止まるため)
export function useNightScheme(enabled: boolean) {
  const [night, setNight] = useState(() => isNight(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      clearTimeout(timer);
      const now = new Date();
      setNight(isNight(now));
      timer = setTimeout(check, nextSwitch(now).getTime() - now.getTime() + 100); // 境目の直後に見直す
    };
    timer = setTimeout(check, nextSwitch(new Date()).getTime() - Date.now() + 100);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    Appearance.setColorScheme(enabled && night ? 'dark' : 'unspecified');
  }, [enabled, night]);
}
