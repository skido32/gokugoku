import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useChildSettings } from '@/components/pages/ChildSettings/hooks';
import { dashboardKeys } from '@/hooks/use-dashboard';
import { sessionKeys } from '@/hooks/use-session';
import { answerConfirm } from '@/test/confirm';
import { AO, MOMO } from '@/test/fixtures';
import { createWrapper, fetchMock, requestWith, serve } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const asChild = ({ id, name, color, position, default_feeding_kind, birthday }: typeof AO) => ({
  id,
  name,
  color,
  position,
  default_feeding_kind,
  birthday,
});

type Routes = Parameters<typeof serve>[0];

async function renderChildSettings(id: string | null, routes: Routes = {}, children = [asChild(AO), asChild(MOMO)]) {
  serve({ 'GET /v1/children': [[200, { children }]], 'GET /v1/dashboard': [[200, {}]], ...routes });
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  const hook = await renderHook(() => useChildSettings(id), { wrapper });
  await waitFor(() => expect(hook.result.current.status).toBe('ready'));
  return { ...hook, queryClient };
}

describe('useChildSettings(変更)', () => {
  it('今の値を出し、他の子の色は選べない', async () => {
    const { result } = await renderChildSettings('c-momo');

    expect(result.current).toMatchObject({
      isNew: false,
      title: 'もも',
      name: 'もも',
      color: 'pink',
      kind: 'mixed',
      position: 1,
      positionCount: 2,
      usedColors: ['blue'],
      canSave: false, // 何も変えていない
      canDelete: true,
    });
  });

  it('変えた項目だけを送り、ホームも取り直して戻る', async () => {
    const { result, queryClient } = await renderChildSettings('c-ao', {
      'PATCH /v1/children/c-ao': [[200, { ...asChild(AO), name: 'あおい', position: 1 }]],
    });
    queryClient.setQueryData(dashboardKeys.all, { stale: true });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');

    await act(() => result.current.onChangeName('  あおい '));
    await act(() => result.current.onChangePosition(1));
    await act(() => result.current.onChangeKind('breast'));
    await act(() => result.current.onChangeKind('formula')); // 元に戻した項目は送らない
    expect(result.current.canSave).toBe(true);
    await act(() => result.current.onSave());

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(requestWith('PATCH').body).toEqual({ child: { name: 'あおい', position: 1 } });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: dashboardKeys.all });
  });

  it('生年月日を入れる・消すと、その項目だけを送る', async () => {
    const { result } = await renderChildSettings('c-ao', {
      'PATCH /v1/children/c-ao': [[200, { ...asChild(AO), birthday: '2026-10-01' }]],
    });
    expect(result.current.birthday).toBeNull();

    await act(() => result.current.onChangeBirthday(new Date(2026, 9, 1)));
    expect(result.current.birthday?.getDate()).toBe(1);
    await act(() => result.current.onSave());

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(requestWith('PATCH').body).toEqual({ child: { birthday: '2026-10-01' } });
  });

  it('生年月日を消すと null を送る', async () => {
    const { result } = await renderChildSettings(
      'c-ao',
      { 'PATCH /v1/children/c-ao': [[200, asChild(AO)]] },
      [{ ...asChild(AO), birthday: '2026-10-01' }, asChild(MOMO)],
    );
    expect(result.current.birthday?.getMonth()).toBe(9);

    await act(() => result.current.onChangeBirthday(null));
    await act(() => result.current.onSave());

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(requestWith('PATCH').body).toEqual({ child: { birthday: null } });
  });

  it('未来の生年月日は、選び直すよう伝える', async () => {
    const { result } = await renderChildSettings('c-ao', {
      'PATCH /v1/children/c-ao': [[422, { error: { code: 'validation_failed', message: 'invalid', details: { birthday: ['in_future'] } } }]],
    });

    await act(() => result.current.onChangeBirthday(new Date(2026, 9, 1)));
    await act(() => result.current.onSave());

    await waitFor(() => expect(result.current.error).toBe('生年月日に、未来の日付は選べません。'));
  });

  it('名前が空なら保存できない', async () => {
    const { result } = await renderChildSettings('c-ao');

    await act(() => result.current.onChangeName('  '));

    expect(result.current.nameError).toBe('名前を入れてください');
    expect(result.current.canSave).toBe(false);
  });

  it('同時に他の人が同じ色を選んでいたら、別の色を選ぶよう伝える', async () => {
    const { result } = await renderChildSettings('c-ao', {
      'PATCH /v1/children/c-ao': [[422, { error: { code: 'validation_failed', details: { color: ['taken'] } } }]],
    });

    await act(() => result.current.onChangeColor('green'));
    await act(() => result.current.onSave());

    await waitFor(() => expect(result.current.error).toMatch(/ほかの子が使っています/));
    expect(router.back).not.toHaveBeenCalled();
  });

  it('確認してから削除し、戻る', async () => {
    const alert = answerConfirm('confirm');
    const { result } = await renderChildSettings('c-ao', { 'DELETE /v1/children/c-ao': [[204]] });

    await act(() => result.current.onDelete());

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(alert).toHaveBeenCalledWith('あおを削除しますか？', expect.stringContaining('記録も、すべて消えます'), expect.anything(), expect.anything());
  });

  it('最後の1人は削除できない', async () => {
    const { result } = await renderChildSettings('c-ao', {}, [asChild(AO)]);

    expect(result.current.canDelete).toBe(false);
    expect(result.current.positionCount).toBe(1);
  });

  it('開いている間に他の人が削除したら、戻る', async () => {
    serve({ 'GET /v1/children': [[200, { children: [asChild(MOMO)] }]] });
    const { queryClient, wrapper } = createWrapper();
    queryClient.setQueryData(sessionKeys.token, 'token');

    const { result } = await renderHook(() => useChildSettings('c-ao'), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('missing'));
    expect(router.back).toHaveBeenCalled();
  });
});

describe('useChildSettings(追加)', () => {
  it('空いている最初の色と、ミルクで始め、名前・色・種類を送る', async () => {
    const { result } = await renderChildSettings(null, {
      'POST /v1/children': [[201, { ...asChild(AO), id: 'c-new', name: 'そら', color: 'green', position: 2 }]],
    });

    expect(result.current).toMatchObject({ isNew: true, name: '', color: 'green', kind: 'formula', canSave: false, canDelete: false, positionCount: 0 });

    await act(() => result.current.onChangeName('そら'));
    await act(() => result.current.onSave());

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(requestWith('POST').body).toEqual({ child: { name: 'そら', color: 'green', default_feeding_kind: 'formula' } });
    expect(fetchMock.mock.calls.filter(([, init]) => init.method === 'POST')).toHaveLength(1);
  });
});
