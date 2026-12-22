import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useCreateFamily } from '@/components/pages/CreateFamily/hooks';
import { sessionKeys } from '@/hooks/use-session';
import { createWrapper, requestOf, respond } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), replace: jest.fn() } }));
jest.mock('@/lib/time-zone', () => ({ deviceTimeZone: () => 'Asia/Tokyo' }));

const ME = { user: { id: 'u1', name: 'ママ' }, family: null };
const FAMILY = { id: 'f1', name: '山田家', time_zone: 'Asia/Tokyo', members: [] };

async function renderCreateFamily() {
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  queryClient.setQueryData(sessionKeys.me, ME);
  const hook = await renderHook(() => useCreateFamily(), { wrapper });
  return { ...hook, queryClient };
}

async function fillIn(result: Awaited<ReturnType<typeof renderCreateFamily>>['result']) {
  await act(() => result.current.onChangeFamilyName(' 山田家 '));
  const [first, second] = result.current.childFields;
  await act(() => result.current.onChangeChildName(first.key, 'あお'));
  await act(() => result.current.onChangeChildName(second.key, 'もも '));
}

describe('useCreateFamily', () => {
  it('ふたご向けに、子どもの欄を2つ用意し、並べた順に色を割り当てる', async () => {
    const { result } = await renderCreateFamily();

    expect(result.current.childFields.map((child) => child.color)).toEqual(['blue', 'pink']);
    expect(result.current.canSubmit).toBe(false);
  });

  it('子どもは1〜4人まで。消すと、後ろの子の色が繰り上がる', async () => {
    const { result } = await renderCreateFamily();

    await act(() => result.current.onAddChild());
    await act(() => result.current.onAddChild());
    expect(result.current.childFields).toHaveLength(4);
    expect(result.current.canAddChild).toBe(false);
    await act(() => result.current.onAddChild());
    expect(result.current.childFields).toHaveLength(4);

    await act(() => result.current.onRemoveChild(result.current.childFields[0].key));
    expect(result.current.childFields.map((child) => child.color)).toEqual(['blue', 'pink', 'green']);

    for (const child of result.current.childFields.slice(1)) {
      await act(() => result.current.onRemoveChild(child.key));
    }
    expect(result.current.childFields).toHaveLength(1);
    expect(result.current.canRemoveChild).toBe(false);
  });

  it('家族名と、1人以上の名前がそろうまで、作れない。長すぎると知らせる', async () => {
    const { result } = await renderCreateFamily();

    await act(() => result.current.onChangeFamilyName('山田家'));
    expect(result.current.canSubmit).toBe(false);
    await act(() => result.current.onChangeChildName(result.current.childFields[1].key, 'もも'));
    expect(result.current.canSubmit).toBe(true);

    await act(() => result.current.onChangeChildName(result.current.childFields[0].key, 'あ'.repeat(21)));
    expect(result.current.canSubmit).toBe(false);
    await act(() => result.current.onChangeChildName(result.current.childFields[0].key, 'あお'));
    expect(result.current.canSubmit).toBe(true);

    await act(() => result.current.onChangeFamilyName('あ'.repeat(31)));
    expect(result.current.familyNameError).toBe('30文字までにしてください');
    expect(result.current.canSubmit).toBe(false);
  });

  it('家族と子どもをまとめて作り、招待の画面に進む(まだホームには切り替えない)', async () => {
    respond(201, FAMILY);
    const { result, queryClient } = await renderCreateFamily();

    await fillIn(result);
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/invite-partner'));
    expect(requestOf(0)).toMatchObject({
      method: 'POST',
      body: { family: { name: '山田家', time_zone: 'Asia/Tokyo', children: [{ name: 'あお', default_feeding_kind: 'formula' }, { name: 'もも', default_feeding_kind: 'formula' }] } },
    });
    expect(queryClient.getQueryData(sessionKeys.me)).toMatchObject({ family: { id: 'f1' } });
    expect(queryClient.getQueryData(sessionKeys.inviting)).toBe(true);
  });

  it('子どもごとに、いつもの種類を選んで作れる。最初はミルク', async () => {
    respond(201, FAMILY);
    const { result } = await renderCreateFamily();
    expect(result.current.childFields.map((child) => child.kind)).toEqual(['formula', 'formula']);

    await fillIn(result);
    await act(() => result.current.onChangeChildKind(result.current.childFields[1].key, 'breast'));
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/invite-partner'));
    expect(requestOf(0).body).toMatchObject({
      family: { children: [{ name: 'あお', default_feeding_kind: 'formula' }, { name: 'もも', default_feeding_kind: 'breast' }] },
    });
  });

  it('子どもが1人なら、空の欄を消さなくても、1人だけで作れる', async () => {
    respond(201, FAMILY);
    const { result } = await renderCreateFamily();

    await act(() => result.current.onChangeFamilyName('山田家'));
    await act(() => result.current.onChangeChildName(result.current.childFields[0].key, 'あお'));
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/invite-partner'));
    expect(requestOf(0).body).toMatchObject({ family: { children: [{ name: 'あお' }] } });
  });

  it('送り直して「すでに家族に入っている」なら、作れていたとみなして進む', async () => {
    respond(409, { error: { code: 'already_in_family', message: 'Conflict' } });
    respond(200, { user: ME.user, family: { id: 'f1', name: '山田家', role: 'owner' } });
    const { result } = await renderCreateFamily();

    await fillIn(result);
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/invite-partner'));
    expect(requestOf(1).url).toMatch(/\/v1\/me$/);
  });

  it('通信できなければ、知らせて入力を残す', async () => {
    const { fetchMock } = jest.requireActual<typeof import('@/test/helpers')>('@/test/helpers');
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    const { result } = await renderCreateFamily();

    await fillIn(result);
    await act(() => result.current.onSubmit());

    await waitFor(() => expect(result.current.error).toMatch(/通信できませんでした/));
    expect(result.current.familyName).toBe(' 山田家 ');
    expect(router.replace).not.toHaveBeenCalled();
  });
});
