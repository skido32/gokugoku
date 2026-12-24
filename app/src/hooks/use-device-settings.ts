import { useQuery, useQueryClient } from '@tanstack/react-query';

import { DEFAULT_DEVICE_SETTINGS, loadDeviceSettings, saveDeviceSettings, type DeviceSettings } from '@/lib/device-settings';

export const deviceSettingsKeys = { all: ['device', 'settings'] as const };

// 端末ごとの設定。変えたらすぐ画面に反映し、裏で保存する(サインアウトしても残す)
export function useDeviceSettings() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: deviceSettingsKeys.all,
    queryFn: loadDeviceSettings,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const settings = query.data ?? DEFAULT_DEVICE_SETTINGS;

  const update = async (changes: Partial<DeviceSettings>) => {
    // 読み込みの途中で変えたら、読み込みを止める(遅れて届いた古い値で、上書きされないように)
    await queryClient.cancelQueries({ queryKey: deviceSettingsKeys.all });
    const current = queryClient.getQueryData<DeviceSettings>(deviceSettingsKeys.all) ?? DEFAULT_DEVICE_SETTINGS;
    const next = { ...current, ...changes };
    queryClient.setQueryData(deviceSettingsKeys.all, next);
    saveDeviceSettings(next).catch(() => undefined); // 保存できなくても、この起動の間は効く
  };

  return { settings, loaded: !query.isPending, update };
}
