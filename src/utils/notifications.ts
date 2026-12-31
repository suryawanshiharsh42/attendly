
import type { NotificationType } from "../types";
import { addAppNotification } from "./notificationHistory";

export function isNotificationSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window
  );
}

export function getNotificationPermission():
  | NotificationPermission
  | "unsupported" {
  if (!isNotificationSupported()) {
    return "unsupported";
  }

  return Notification.permission;
}

export async function requestNotificationPermission():
  Promise<NotificationPermission | "unsupported"> {
  if (!isNotificationSupported()) {
    return "unsupported";
  }

  try {
    return await Notification.requestPermission();
  } catch (error) {
    console.error(
      "Attendly: Unable to request notification permission.",
      error
    );

    return "denied";
  }
}

export function sendNotification(
  title: string,
  body: string,
  type: NotificationType = "LECTURE_REMINDER"
): boolean {
  if (!isNotificationSupported()) {
    console.error("Attendly: Notifications are not supported.");
    return false;
  }

  if (Notification.permission !== "granted") {
    console.error(
      "Attendly: Notification permission is:",
      Notification.permission
    );

    return false;
  }

  try {
    const notification = new Notification(title, {
      body,
      requireInteraction: true,
      silent: false,
    });

    notification.onshow = () => {
      console.info("Attendly: Notification displayed.");
    };

    notification.onerror = (event) => {
      console.error(
        "Attendly: Browser notification error.",
        event
      );
    };

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    // Save the notification in Attendly history.
    addAppNotification(type, title, body);

    return true;
  } catch (error) {
    console.error(
      "Attendly: Failed to create notification.",
      error
    );

    return false;
  }
}
