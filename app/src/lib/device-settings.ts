import AsyncStorage from '@react-native-async-storage/async-storage';

// 端末ごとの設定(design.md 5.3)。秘密ではないため、AsyncStorage に置く
export type DeviceSettings = {
  autoOpenEditor: boolean; // 押したら量の入力を開く(F-FEED-12)
  nightScheme: boolean; // 夜は暗い配色にする(端末がライトでも、19時〜6時は夜の配色。design.md 5.3)
};

export const DEFAULT_DEVICE_SETTINGS: DeviceSettings = { autoOpenEditor: false, nightScheme: true };

const KEY = 'gokugoku.device_settings';

// 読めない・壊れているときは既定に戻す(設定のせいで記録できなくならないように)
export async function loadDeviceSettings(): Promise<DeviceSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return { ...DEFAULT_DEVICE_SETTINGS, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return DEFAULT_DEVICE_SETTINGS;
  }
}

export async function saveDeviceSettings(settings: DeviceSettings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(settings));
}
