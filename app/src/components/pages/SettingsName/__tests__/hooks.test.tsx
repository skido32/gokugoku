import { act, renderHook, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { useSettingsName } from '@/components/pages/SettingsName/hooks';
import { sessionKeys } from '@/hooks/use-session';
import type { Me } from '@/lib/api';
import { createWrapper, requestWith, serve } from '@/test/helpers';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const ME: Me = { user: { id: 'u1', name: 'ママ' }, family: { id: 'f1', name: '山田家', role: 'owner' } };

async function renderSettingsName() {
  serve({
    'GET /v1/me': [[200, ME]],
    'PATCH /v1/me': [[200, { ...ME, user: { id: 'u1', name: 'かあさん' } }]],
  });
  const { queryClient, wrapper } = createWrapper();
  queryClient.setQueryData(sessionKeys.token, 'token');
  queryClient.setQueryData(sessionKeys.me, ME);
  const hook = await renderHook(() => useSettingsName(), { wrapper });
  return { ...hook, queryClient };
}

describe('useSettingsName', () => {
  it('今の呼び名から始め、変えるまで保存できない', async () => {
    const { result } = await renderSettingsName();

    expect(result.current.name).toBe('ママ');
    expect(result.current.canSave).toBe(false);
  });

  it('保存すると、自分の情報を更新して戻る', async () => {
    const { result, queryClient } = await renderSettingsName();

    await act(() => result.current.onChangeName(' かあさん '));
    await act(() => result.current.onSave());

    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(requestWith('PATCH').body).toEqual({ user: { name: 'かあさん' } });
    expect(queryClient.getQueryData<Me>(sessionKeys.me)?.user.name).toBe('かあさん');
  });

  it('長すぎる呼び名は、保存できない', async () => {
    const { result } = await renderSettingsName();

    await act(() => result.current.onChangeName('あ'.repeat(21)));

    expect(result.current.error).toBe('20文字までにしてください');
    expect(result.current.canSave).toBe(false);
  });
});
