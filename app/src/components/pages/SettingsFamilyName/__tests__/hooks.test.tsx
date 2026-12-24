import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useSettingsFamilyName } from '@/components/pages/SettingsFamilyName/hooks';
import { familyKeys } from '@/hooks/use-family';
import { sessionKeys } from '@/hooks/use-session';
import type { Family, Me } from '@/lib/api';
import { createWrapper, requestWith, serve } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const ME: Me = { user: { id: 'u1', name: 'ママ' }, family: { id: 'f1', name: '山田家' } };
const FAMILY: Family = { id: 'f1', name: '山田家', time_zone: 'Asia/Tokyo', members: [] };

async function renderSettingsFamilyName() {
  serve({
    'GET /v1/me': [[200, ME]],
    'GET /v1/family': [[200, FAMILY]],
    'PATCH /v1/family': [[200, { ...FAMILY, name: '山田さんち' }]],
  });
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  queryClient.setQueryData(sessionKeys.me, ME);
  queryClient.setQueryData(familyKeys.detail, FAMILY);
  const hook = await renderHook(() => useSettingsFamilyName(), { wrapper });
  return { ...hook, queryClient };
}

describe('useSettingsFamilyName', () => {
  it('今の家族の名前から始め、変えるまで保存できない', async () => {
    const { result } = await renderSettingsFamilyName();

    expect(result.current.name).toBe('山田家');
    expect(result.current.canSave).toBe(false);
  });

  it('保存すると、家族と自分の情報の家族の名前を更新して戻る', async () => {
    const { result, queryClient } = await renderSettingsFamilyName();

    await act(() => result.current.onChangeName(' 山田さんち '));
    await act(() => result.current.onSave());

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(requestWith('PATCH').body).toEqual({ family: { name: '山田さんち' } });
    expect(queryClient.getQueryData<Family>(familyKeys.detail)?.name).toBe('山田さんち');
    expect(queryClient.getQueryData<Me>(sessionKeys.me)?.family?.name).toBe('山田さんち');
  });

  it('空や長すぎる名前は、保存できない', async () => {
    const { result } = await renderSettingsFamilyName();

    await act(() => result.current.onChangeName('  '));
    expect(result.current.canSave).toBe(false);

    await act(() => result.current.onChangeName('あ'.repeat(31)));
    expect(result.current.error).toBe('30文字までにしてください');
    expect(result.current.canSave).toBe(false);
  });
});
