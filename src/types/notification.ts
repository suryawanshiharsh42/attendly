
export type NotificationType =
  | "LECTURE_REMINDER"
  | "ATTENDANCE_WARNING"
  | "ATTENDANCE_RECOVERED"
  | "ATTENDANCE_BELOW_TARGET";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}
