import { FadeOut, Keyframe } from 'react-native-reanimated';

// 出し入れの動き(ui-brief.md 3章「動きは控えめに」)。
// 短くし、動いている間も押せる(Reanimated の出し入れは、操作を止めない)。
// 端末の「視差効果を減らす」がオンなら動かさない(Reanimated の既定 ReduceMotion.System)

// 現れる: 少し下から浮かびながら、0.2秒で
export const appear = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 8 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }] },
}).duration(200);

// 消える: 0.25秒で薄くなる
export const disappear = FadeOut.duration(250);
