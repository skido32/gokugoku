import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

// アプリが前面にあるか。背面にある間は、ポーリングを止める(design.md 4.4)
export function useAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => subscription.remove();
  }, []);

  return active;
}
