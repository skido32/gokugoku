import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

// 押している間、ボタンを少し縮める(押した手応え)。
// 縮むのは速く、戻るのは少しゆっくり。視差効果を減らす設定なら、動かさずに切り替わる(withTiming の既定)
export function useFeedButton() {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return {
    pressStyle,
    onPressIn: () => {
      scale.set(withTiming(0.97, { duration: 80 }));
    },
    onPressOut: () => {
      scale.set(withTiming(1, { duration: 160 }));
    },
  };
}
