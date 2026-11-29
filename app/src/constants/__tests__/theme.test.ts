import { CHILD_COLORS, childPalette, palette, type Scheme } from '@/constants/theme';
import { contrastRatio } from '@/lib/contrast';

// 深夜に寝ぼけて見ても読めるよう、文字と背景は WCAG AA(4.5:1)以上にする(ui-brief.md 4)
const AA = 4.5;
const schemes: Scheme[] = ['light', 'dark'];

describe.each(schemes)('%s の配色', (scheme) => {
  const colors = palette[scheme];

  it.each([
    ['文字 / 背景', colors.text, colors.background],
    ['文字 / 面', colors.text, colors.surface],
    ['補足の文字 / 背景', colors.textMuted, colors.background],
    ['補足の文字 / 面', colors.textMuted, colors.surface],
    ['アクセントの上の文字', colors.onAccent, colors.accent],
    ['知らせの文字', colors.onNotice, colors.notice],
  ])('%s は 4.5:1 以上', (_, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(AA);
  });

  it.each(CHILD_COLORS)('子どもの色 %s の上の文字は 4.5:1 以上', (color) => {
    const { fill, onFill } = childPalette[scheme][color];
    expect(contrastRatio(onFill, fill)).toBeGreaterThanOrEqual(AA);
  });
});
