// 色・文字・大きさ(design.md 5.4)。値を変えるときは、設計書も直す
export type Scheme = 'light' | 'dark';

export const palette = {
  light: {
    background: '#FBF5EF', // ミルクのようなベージュ
    surface: '#FFFFFF',
    text: '#4A3A35',
    textMuted: '#7D665D',
    accent: '#A8475F', // ローズ(ロゴ、「全員」ボタン)
    onAccent: '#FFFFFF',
    accentSoft: '#FBE3E8', // 上部の帯など
    accentShadow: '#86344A', // 主なボタンの下の影
    focus: '#E07D95', // 入力中の枠
    disabled: '#E9D3D8',
    onDisabled: '#8A6B72',
    border: '#EADBD0',
    notice: '#FFF1D6',
    onNotice: '#5E400E',
    online: '#5DAE84', // 「共有中」の点
  },
  dark: {
    background: '#2A211F', // ココア
    surface: '#3A2E2B',
    text: '#F6EBE4',
    textMuted: '#C9B4AA',
    accent: '#F2A7B8',
    onAccent: '#2A211F',
    accentSoft: '#3A2A2C',
    accentShadow: '#B9768A',
    focus: '#F2A7B8',
    disabled: '#4A3B3D',
    onDisabled: '#B89CA2',
    border: '#4E3F3B',
    notice: '#4A3A1E',
    onNotice: '#FFE3B0',
    online: '#7CC49C',
  },
} as const;

export type Palette = { [K in keyof typeof palette.light]: string };

// 子どもの色。DB には名前で持つ(ui-brief.md 4)。背景と、その上の文字
export const CHILD_COLORS = ['blue', 'pink', 'green', 'orange', 'purple', 'yellow'] as const;
export type ChildColor = (typeof CHILD_COLORS)[number];

// fill / onFill: ボタンの背景と文字。soft: 顔のアイコンの背景(文字は載せない)
export const childPalette: Record<Scheme, Record<ChildColor, { fill: string; onFill: string; soft: string }>> = {
  light: {
    blue: { fill: '#79A6DC', onFill: '#263A55', soft: '#CFE0F5' },
    pink: { fill: '#F7BCCA', onFill: '#6E2A3C', soft: '#FBD3DD' },
    green: { fill: '#8CCBA6', onFill: '#1F4A33', soft: '#D3EBDD' },
    orange: { fill: '#F4B98A', onFill: '#5E3413', soft: '#FCE0C8' },
    purple: { fill: '#B9A3DE', onFill: '#3B2A5C', soft: '#E3DAF3' },
    yellow: { fill: '#F2D78A', onFill: '#5A4510', soft: '#F8ECC4' },
  },
  dark: {
    blue: { fill: '#7FA6DA', onFill: '#1F2C40', soft: '#9DBCE4' },
    pink: { fill: '#F6B9C7', onFill: '#5A2232', soft: '#F4C2CF' },
    green: { fill: '#8CC7A3', onFill: '#183A28', soft: '#A9D3B9' },
    orange: { fill: '#F0B585', onFill: '#4A280E', soft: '#F2C9A6' },
    purple: { fill: '#B5A0DA', onFill: '#2E2148', soft: '#C8B8E5' },
    yellow: { fill: '#EDD285', onFill: '#463509', soft: '#EEDCA2' },
  },
};

// 見出しと数字は Zen Maru Gothic。本文は OS の標準の書体(design.md 5.4)
export const fonts = {
  roundedMedium: 'ZenMaruGothic_500Medium',
  roundedBold: 'ZenMaruGothic_700Bold',
} as const;

export const sizes = {
  minTouch: 44, // 押せる部分の最小
  button: 56, // ボタンの最小(ui-brief.md 3)
  feedButton: { one: 132, two: 104, many: 72 }, // 授乳ボタンの高さ(子どもの人数ごと)
  allButton: 64, // 「全員」ボタン
  gutter: 16,
  radius: { card: 24, button: 22, input: 18, chip: 13 },
} as const;
