import { clockLabel, clockOffset, elapsedLabel, elapsedParts, lastUsedLabel, msUntilNextMinute } from '@/lib/time';

const at = (iso: string) => Date.parse(iso);

describe('経過時間', () => {
  const fedAt = '2026-11-30T10:00:00Z';

  it.each([
    ['2026-11-30T10:00:59Z', 'たった今'],
    ['2026-11-30T10:01:00Z', '1分前'],
    ['2026-11-30T10:59:59Z', '59分前'],
    ['2026-11-30T11:00:00Z', '1時間前'],
    ['2026-11-30T12:10:30Z', '2時間10分前'],
    ['2026-12-01T10:00:00Z', '1日前'],
  ])('%s には「%s」', (now, label) => {
    expect(elapsedLabel(fedAt, at(now))).toBe(label);
  });

  it('端末の時計が遅れていて、記録が未来に見えても「たった今」', () => {
    expect(elapsedLabel(fedAt, at('2026-11-30T09:58:00Z'))).toBe('たった今');
  });

  it('時計のずれは、サーバーの時刻 − 受け取った端末の時刻', () => {
    expect(clockOffset('2026-11-30T10:00:30Z', at('2026-11-30T10:00:00Z'))).toBe(30_000);
  });

  it('次の分の変わり目まで', () => {
    expect(msUntilNextMinute(at('2026-11-30T10:00:45Z'))).toBe(15_000);
  });
});

describe('時刻の表示(端末の時刻)', () => {
  const now = new Date(2026, 10, 30, 9, 0).getTime();

  it('今日は時刻だけ、昨日は「昨日」、それより前は日付をつける', () => {
    expect(clockLabel(new Date(2026, 10, 30, 8, 5).toISOString(), now)).toBe('8:05');
    expect(clockLabel(new Date(2026, 10, 29, 23, 40).toISOString(), now)).toBe('昨日 23:40');
    expect(clockLabel(new Date(2026, 10, 28, 23, 40).toISOString(), now)).toBe('11/28 23:40');
  });
});

describe('elapsedParts', () => {
  it('数字と単位に分け、末尾の「前」を落とす', () => {
    expect(elapsedParts('2時間10分前')).toEqual([
      { text: '2', number: true },
      { text: '時間', number: false },
      { text: '10', number: true },
      { text: '分', number: false },
    ]);
    expect(elapsedParts('3日前')).toEqual([
      { text: '3', number: true },
      { text: '日', number: false },
    ]);
  });

  it('数字がなければ、そのまま1つにする', () => {
    expect(elapsedParts('たった今')).toEqual([{ text: 'たった今', number: false }]);
  });
});

describe('最後に使った日', () => {
  const lastUsedAt = '2026-12-09T10:00:00Z';

  // サーバーは1日単位でしか記録しないため、2日未満は「最近」にまとめる
  it.each([
    ['2026-12-09T10:00:00Z', '最近使っています'],
    ['2026-12-11T09:59:59Z', '最近使っています'],
    ['2026-12-11T10:00:00Z', '2日前に使いました'],
    ['2026-12-21T10:00:00Z', '12日前に使いました'],
  ])('%s に見ると「%s」', (now, label) => {
    expect(lastUsedLabel(lastUsedAt, at(now))).toBe(label);
  });
});
