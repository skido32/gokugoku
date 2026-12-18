import { emptyOverlay, groupRows, lastFeedings, markSeen, mergeFeedings, type LocalFeed, type Overlay } from '@/lib/home-view';
import { AO, ME, MOMO, dashboard, feeding, feedingResult } from '@/test/fixtures';

const local = (overrides: Partial<LocalFeed> = {}): LocalFeed => ({
  clientRequestId: 'r1',
  childIds: [AO.id, MOMO.id],
  fedAt: '2026-11-30T10:00:00Z',
  status: 'sending',
  result: null,
  seen: false,
  ...overrides,
});

const overlay = (overrides: Partial<Overlay>): Overlay => ({ ...emptyOverlay, ...overrides });

describe('ホームの記録(サーバーとこの端末の操作を重ねる)', () => {
  const older = feeding({ id: 'f0', child_id: AO.id, fed_at: '2026-11-30T07:00:00Z' });

  it('送信中の記録は、子ごとの「いつもの種類」で、仮に出す', () => {
    const entries = mergeFeedings(dashboard({ recent_feedings: [older] }), overlay({ feeds: [local()] }), ME);

    expect(entries.map((entry) => [entry.child_id, entry.kind, entry.status])).toEqual([
      [MOMO.id, 'mixed', 'sending'],
      [AO.id, 'formula', 'sending'],
      [AO.id, 'formula', 'sent'],
    ]);
    expect(entries[0].recorded_by).toEqual(ME);
  });

  it('応答が届いた記録は、ポーリングに現れる前でも出し、現れたら重ねない', () => {
    const created = feeding({ id: 'f1', child_id: AO.id, fed_at: '2026-11-30T10:00:00Z', operation_id: 'op1' });
    const sent = local({ childIds: [AO.id], status: 'sent', result: feedingResult('op1', [created]) });

    expect(mergeFeedings(dashboard(), overlay({ feeds: [sent] }), ME).map((entry) => entry.id)).toEqual(['f1']);
    const polled = mergeFeedings(dashboard({ recent_feedings: [created] }), overlay({ feeds: [sent] }), ME);
    expect(polled.map((entry) => [entry.id, entry.clientRequestId])).toEqual([['f1', 'r1']]);
  });

  it('端末で押した記録の行は、送る前・応答が届いた後・ポーリングに現れた後で、同じキーにする', () => {
    const created = feeding({ id: 'f1', child_id: AO.id, fed_at: '2026-11-30T10:00:00Z', operation_id: 'op1' });
    const sending = local({ childIds: [AO.id] });
    const sent = { ...sending, status: 'sent' as const, result: feedingResult('op1', [created]) };
    const keyOf = (board: ReturnType<typeof dashboard>, feed: LocalFeed) => groupRows(mergeFeedings(board, overlay({ feeds: [feed] }), ME))[0].key;

    expect(keyOf(dashboard(), sending)).toBe('r1');
    expect(keyOf(dashboard(), sent)).toBe('r1');
    expect(keyOf(dashboard({ recent_feedings: [created] }), { ...sent, seen: true })).toBe('r1');
  });

  it('ポーリングに一度現れた記録は、その後ポーリングから消えたら出さない(履歴で削除された)', () => {
    const created = feeding({ id: 'f1', child_id: AO.id, fed_at: '2026-11-30T10:00:00Z', operation_id: 'op1' });
    const sent = local({ childIds: [AO.id], status: 'sent', result: feedingResult('op1', [created]) });
    const before = overlay({ feeds: [sent] });

    expect(markSeen(before, dashboard())).toBe(before); // まだ現れていない
    const seen = markSeen(before, dashboard({ recent_feedings: [created, older] }));
    expect(seen.feeds[0].seen).toBe(true);
    expect(markSeen(seen, dashboard({ recent_feedings: [created] }))).toBe(seen); // 変わらなければ同じもの

    expect(mergeFeedings(dashboard({ recent_feedings: [older] }), seen, ME).map((entry) => entry.id)).toEqual(['f0']);
  });

  it('取り消した操作は、ポーリングにまだ残っていても出さない', () => {
    const created = feeding({ id: 'f1', child_id: AO.id, fed_at: '2026-11-30T10:00:00Z', operation_id: 'op1' });
    const sent = local({ status: 'sent', result: feedingResult('op1', [created]) });
    const view = overlay({ feeds: [sent], undone: new Set(['r1']) });

    expect(mergeFeedings(dashboard({ recent_feedings: [created, older] }), view, ME).map((entry) => entry.id)).toEqual(['f0']);
  });

  it('種類を変えた記録は、新しい種類で出す。母乳なら量を消す', () => {
    const withAmount = feeding({ id: 'f1', child_id: AO.id, fed_at: '2026-11-30T10:00:00Z', amount_ml: 100 });

    const [entry] = mergeFeedings(dashboard({ recent_feedings: [withAmount] }), overlay({ edits: { f1: { kind: 'breast' } } }), ME);
    expect([entry.kind, entry.amount_ml]).toEqual(['breast', null]);

    const [mixed] = mergeFeedings(dashboard({ recent_feedings: [withAmount] }), overlay({ edits: { f1: { kind: 'mixed' } } }), ME);
    expect([mixed.kind, mixed.amount_ml]).toEqual(['mixed', 100]);
  });

  it('量を入れた記録は、新しい量で出す', () => {
    const [entry] = mergeFeedings(
      dashboard({ recent_feedings: [feeding({ id: 'f1', child_id: AO.id, fed_at: '2026-11-30T10:00:00Z' })] }),
      overlay({ edits: { f1: { kind: 'formula', amount_ml: 140 } } }),
      ME,
    );
    expect([entry.kind, entry.amount_ml]).toEqual(['formula', 140]);
  });

  it('前回の記録: 直近24時間になければ、それより前の記録を使う。取り消したものは使わない', () => {
    const lastWeek = feeding({ id: 'old', child_id: MOMO.id, fed_at: '2026-11-25T10:00:00Z', operation_id: 'op-old' });
    const board = dashboard({ children: [AO, { ...MOMO, last_feeding: lastWeek }], recent_feedings: [older] });
    const entries = mergeFeedings(board, emptyOverlay, ME);

    const latest = lastFeedings(board, entries, emptyOverlay);
    expect(latest[AO.id]?.id).toBe('f0');
    expect(latest[MOMO.id]?.id).toBe('old');

    const undoneOld = overlay({ feeds: [local({ status: 'sent', result: feedingResult('op-old', [lastWeek]) })], undone: new Set(['r1']) });
    expect(lastFeedings(board, entries, undoneOld)[MOMO.id]).toBeNull();
  });

  it('「全員」の記録は、1行にまとめる', () => {
    const together = [
      feeding({ id: 'f1', child_id: AO.id, fed_at: '2026-11-30T10:00:00Z', operation_id: 'op1' }),
      feeding({ id: 'f2', child_id: MOMO.id, fed_at: '2026-11-30T10:00:00Z', operation_id: 'op1', kind: 'mixed' }),
    ];
    const rows = groupRows(mergeFeedings(dashboard({ recent_feedings: [...together, older] }), emptyOverlay, ME));

    expect(rows.map((row) => row.key)).toEqual(['op1', 'op-f0']);
    expect(rows[0].items.map((item) => item.childId).sort()).toEqual([AO.id, MOMO.id].sort());
  });
});
