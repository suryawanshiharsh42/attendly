
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  addAppNotification,
  getStoredNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearNotificationHistory,
  getUnreadNotificationCount,
} from "./notificationHistory";

function createMockStorage(): Storage {
  const store = new Map<string, string>();

  return {
    get length() {
      return store.size;
    },

    clear() {
      store.clear();
    },

    getItem(key: string) {
      return store.get(key) ?? null;
    },

    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },

    removeItem(key: string) {
      store.delete(key);
    },

    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe("notificationHistory", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", createMockStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("adds and retrieves a notification", () => {
    const notification = addAppNotification(
      "LECTURE_REMINDER",
      "Upcoming Lecture",
      "Data Structures starts in 15 minutes."
    );

    const stored = getStoredNotifications();

    expect(stored).toHaveLength(1);
    expect(stored[0].id).toBe(notification.id);
    expect(stored[0].title).toBe("Upcoming Lecture");
    expect(stored[0].read).toBe(false);
  });

  it("returns notifications newest first", () => {
    localStorage.setItem(
      "attendly_notifications",
      JSON.stringify([
        {
          id: "older",
          type: "LECTURE_REMINDER",
          title: "Older",
          message: "Older notification",
          createdAt: "2026-01-01T09:00:00.000Z",
          read: false,
        },
        {
          id: "newer",
          type: "ATTENDANCE_WARNING",
          title: "Newer",
          message: "Newer notification",
          createdAt: "2026-01-02T09:00:00.000Z",
          read: false,
        },
      ])
    );

    const stored = getStoredNotifications();

    expect(stored[0].id).toBe("newer");
    expect(stored[1].id).toBe("older");
  });

  it("marks an individual notification as read", () => {
    const notification = addAppNotification(
      "ATTENDANCE_WARNING",
      "Attendance Warning",
      "Attendance is below target."
    );

    markNotificationAsRead(notification.id);

    expect(getStoredNotifications()[0].read).toBe(true);
  });

  it("marks all notifications as read", () => {
    addAppNotification(
      "LECTURE_REMINDER",
      "Lecture Reminder",
      "Lecture starts soon."
    );

    addAppNotification(
      "ATTENDANCE_WARNING",
      "Attendance Warning",
      "Attendance is at risk."
    );

    markAllNotificationsAsRead();

    expect(
      getStoredNotifications().every(
        (notification) => notification.read
      )
    ).toBe(true);

    expect(getUnreadNotificationCount()).toBe(0);
  });

  it("deletes an individual notification", () => {
    const first = addAppNotification(
      "LECTURE_REMINDER",
      "First",
      "First notification."
    );

    addAppNotification(
      "ATTENDANCE_WARNING",
      "Second",
      "Second notification."
    );

    deleteNotification(first.id);

    const stored = getStoredNotifications();

    expect(stored).toHaveLength(1);
    expect(stored[0].title).toBe("Second");
  });

  it("clears all notification history", () => {
    addAppNotification(
      "LECTURE_REMINDER",
      "Reminder",
      "Lecture starts soon."
    );

    clearNotificationHistory();

    expect(getStoredNotifications()).toHaveLength(0);
  });

  it("counts unread notifications correctly", () => {
    const first = addAppNotification(
      "LECTURE_REMINDER",
      "First",
      "First notification."
    );

    addAppNotification(
      "ATTENDANCE_WARNING",
      "Second",
      "Second notification."
    );

    markNotificationAsRead(first.id);

    expect(getUnreadNotificationCount()).toBe(1);
  });

  it("returns an empty array for invalid stored JSON", () => {
    localStorage.setItem(
      "attendly_notifications",
      "invalid-json"
    );

    expect(getStoredNotifications()).toEqual([]);
  });

  it("ignores invalid notification entries", () => {
    localStorage.setItem(
      "attendly_notifications",
      JSON.stringify([
        {
          id: "valid",
          type: "LECTURE_REMINDER",
          title: "Reminder",
          message: "Lecture starts soon.",
          createdAt: "2026-12-31T09:00:00.000Z",
          read: false,
        },
        {
          id: "invalid",
          type: "UNKNOWN_TYPE",
          title: "Invalid",
          message: "Invalid notification.",
          createdAt: "2026-12-31T09:00:00.000Z",
          read: false,
        },
      ])
    );

    const stored = getStoredNotifications();

    expect(stored).toHaveLength(1);
    expect(stored[0].id).toBe("valid");
  });

  it("returns zero unread notifications when history is empty", () => {
    expect(getUnreadNotificationCount()).toBe(0);
  });
});
