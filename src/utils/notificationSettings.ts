
import type { NotificationSettings } from "../types";
import { DEFAULT_NOTIFICATION_SETTINGS } from "../types";
import { loadData, saveData } from "./storage";

const STORAGE_KEY = "attendly_notification_settings";

export function getNotificationSettings(): NotificationSettings {
  return loadData<NotificationSettings>(
    STORAGE_KEY,
    DEFAULT_NOTIFICATION_SETTINGS
  );
}

export function saveNotificationSettings(
  settings: NotificationSettings
): void {
  saveData(STORAGE_KEY, settings);
}

export function updateNotificationSetting(
  key: keyof NotificationSettings,
  enabled: boolean
): NotificationSettings {
  const currentSettings = getNotificationSettings();

  const updatedSettings: NotificationSettings = {
    ...currentSettings,
    [key]: enabled,
  };

  saveNotificationSettings(updatedSettings);

  return updatedSettings;
}
