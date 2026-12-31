
import type {
  AppNotification,
  NotificationType,
} from "../types";

const STORAGE_KEY = "attendly_notifications";

const MAX_NOTIFICATIONS = 100;

function isValidNotification(
  value: unknown
): value is AppNotification {
  if (!value || typeof value !== "object") {
    return false;
  }

  const notification = value as AppNotification;

  const validTypes: NotificationType[] = [
    "LECTURE_REMINDER",
    "ATTENDANCE_WARNING",
    "ATTENDANCE_RECOVERED",
    "ATTENDANCE_BELOW_TARGET",
  ];

  return (
    typeof notification.id === "string" &&
    validTypes.includes(notification.type) &&
    typeof notification.title === "string" &&
    typeof notification.message === "string" &&
    typeof notification.createdAt === "string" &&
    typeof notification.read === "boolean"
  );
}

export function getStoredNotifications(): AppNotification[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const storedData = localStorage.getItem(STORAGE_KEY);

    if (!storedData) {
      return [];
    }

    const parsed: unknown = JSON.parse(storedData);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(isValidNotification)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
  } catch {
    return [];
  }
}

function saveNotifications(
  notifications: AppNotification[]
): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(
        notifications.slice(0, MAX_NOTIFICATIONS)
      )
    );
  } catch (error) {
    console.error(
      "Attendly: Unable to save notification history.",
      error
    );
  }
}

export function addAppNotification(
  type: NotificationType,
  title: string,
  message: string
): AppNotification {
  const notification: AppNotification = {
    id: crypto.randomUUID(),
    type,
    title,
    message,
    createdAt: new Date().toISOString(),
    read: false,
  };

  const existingNotifications = getStoredNotifications();

  saveNotifications([
    notification,
    ...existingNotifications,
  ]);

  return notification;
}

export function markNotificationAsRead(
  notificationId: string
): void {
  const notifications = getStoredNotifications();

  saveNotifications(
    notifications.map((notification) =>
      notification.id === notificationId
        ? { ...notification, read: true }
        : notification
    )
  );
}

export function markAllNotificationsAsRead(): void {
  const notifications = getStoredNotifications();

  saveNotifications(
    notifications.map((notification) => ({
      ...notification,
      read: true,
    }))
  );
}

export function deleteNotification(
  notificationId: string
): void {
  const notifications = getStoredNotifications();

  saveNotifications(
    notifications.filter(
      (notification) => notification.id !== notificationId
    )
  );
}

export function clearNotificationHistory(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error(
      "Attendly: Unable to clear notification history.",
      error
    );
  }
}

export function getUnreadNotificationCount(): number {
  return getStoredNotifications().filter(
    (notification) => !notification.read
  ).length;
}
