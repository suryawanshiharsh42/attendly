
export interface NotificationSettings {
  lectureRemindersEnabled: boolean;
  attendanceAlertsEnabled: boolean;
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  lectureRemindersEnabled: true,
  attendanceAlertsEnabled: true,
};
