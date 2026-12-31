
import { useEffect, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  X,
  CalendarClock,
  AlertTriangle,
  TrendingUp,
  AlertCircle,
  Trash,
} from "lucide-react";

import type { AppNotification } from "../../types";

import {
  getStoredNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearNotificationHistory,
} from "../../utils/notificationHistory";

type NotificationFilter = "ALL" | "UNREAD" | "READ";

function getNotificationIcon(type: AppNotification["type"]) {
  switch (type) {
    case "LECTURE_REMINDER":
      return <CalendarClock size={18} />;
    case "ATTENDANCE_WARNING":
      return <AlertTriangle size={18} />;
    case "ATTENDANCE_RECOVERED":
      return <TrendingUp size={18} />;
    case "ATTENDANCE_BELOW_TARGET":
      return <AlertCircle size={18} />;
    default:
      return <Bell size={18} />;
  }
}

function formatNotificationDate(date: string): string {
  const notificationDate = new Date(date);

  if (Number.isNaN(notificationDate.getTime())) {
    return "Unknown date";
  }

  return notificationDate.toLocaleString([], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<NotificationFilter>("ALL");

  const [notifications, setNotifications] = useState<AppNotification[]>(
    () => getStoredNotifications()
  );

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  const filteredNotifications = notifications.filter(
    (notification) => {
      if (filter === "UNREAD") return !notification.read;
      if (filter === "READ") return notification.read;
      return true;
    }
  );

  function refreshNotifications() {
    setNotifications(getStoredNotifications());
  }

  useEffect(() => {
    const intervalId = window.setInterval(
      refreshNotifications,
      5000
    );

    return () => window.clearInterval(intervalId);
  }, []);

  function handleToggle() {
    const nextOpenState = !isOpen;
    setIsOpen(nextOpenState);

    if (nextOpenState) {
      refreshNotifications();
    }
  }

  function handleMarkAsRead(notificationId: string) {
    markNotificationAsRead(notificationId);
    refreshNotifications();
  }

  function handleMarkAllAsRead() {
    markAllNotificationsAsRead();
    refreshNotifications();
  }

  function handleDelete(notificationId: string) {
    deleteNotification(notificationId);
    refreshNotifications();
  }

  function handleClearAll() {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete all notifications?"
    );

    if (!confirmed) return;

    clearNotificationHistory();
    refreshNotifications();
  }

  return (
    <div className="notification-center">
      <button
        type="button"
        className="notification-trigger"
        onClick={handleToggle}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            className="notification-backdrop"
            aria-label="Close notifications"
            onClick={() => setIsOpen(false)}
          />

          <div className="notification-panel">
            <div className="notification-panel-header">
              <div>
                <h3>Notifications</h3>
                <p>
                  {unreadCount === 0
                    ? "You're all caught up"
                    : `${unreadCount} unread notification${
                        unreadCount === 1 ? "" : "s"
                      }`}
                </p>
              </div>

              <div className="notification-header-actions">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notification-action-button"
                    onClick={handleMarkAllAsRead}
                    title="Mark all as read"
                    aria-label="Mark all as read"
                  >
                    <CheckCheck size={17} />
                  </button>
                )}

                {notifications.length > 0 && (
                  <button
                    type="button"
                    className="notification-action-button notification-delete-button"
                    onClick={handleClearAll}
                    title="Clear all notifications"
                    aria-label="Clear all notifications"
                  >
                    <Trash size={17} />
                  </button>
                )}

                <button
                  type="button"
                  className="notification-action-button"
                  onClick={() => setIsOpen(false)}
                  title="Close notifications"
                  aria-label="Close notifications"
                >
                  <X size={17} />
                </button>
              </div>
            </div>

            <div className="notification-filters">
              <button
                type="button"
                className={filter === "ALL" ? "active" : ""}
                onClick={() => setFilter("ALL")}
              >
                All
                <span>{notifications.length}</span>
              </button>

              <button
                type="button"
                className={filter === "UNREAD" ? "active" : ""}
                onClick={() => setFilter("UNREAD")}
              >
                Unread
                <span>{unreadCount}</span>
              </button>

              <button
                type="button"
                className={filter === "READ" ? "active" : ""}
                onClick={() => setFilter("READ")}
              >
                Read
                <span>{notifications.length - unreadCount}</span>
              </button>
            </div>

            <div className="notification-list">
              {filteredNotifications.length === 0 ? (
                <div className="notification-empty">
                  <Bell size={32} />
                  <h4>
                    {filter === "UNREAD"
                      ? "No unread notifications"
                      : filter === "READ"
                        ? "No read notifications"
                        : "No notifications yet"}
                  </h4>
                  <p>
                    {filter === "ALL"
                      ? "Lecture reminders and attendance alerts will appear here."
                      : "There are no notifications in this category."}
                  </p>
                </div>
              ) : (
                filteredNotifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`notification-item ${
                      notification.read
                        ? "notification-read"
                        : "notification-unread"
                    }`}
                  >
                    <div className="notification-item-icon">
                      {getNotificationIcon(notification.type)}
                    </div>

                    <div className="notification-item-content">
                      <div className="notification-item-heading">
                        <h4>{notification.title}</h4>

                        {!notification.read && (
                          <span className="notification-unread-dot" />
                        )}
                      </div>

                      <p>{notification.message}</p>

                      <span className="notification-time">
                        {formatNotificationDate(
                          notification.createdAt
                        )}
                      </span>
                    </div>

                    <div className="notification-item-actions">
                      {!notification.read && (
                        <button
                          type="button"
                          className="notification-action-button"
                          title="Mark as read"
                          aria-label="Mark notification as read"
                          onClick={() =>
                            handleMarkAsRead(notification.id)
                          }
                        >
                          <Check size={16} />
                        </button>
                      )}

                      <button
                        type="button"
                        className="notification-action-button notification-delete-button"
                        title="Delete notification"
                        aria-label="Delete notification"
                        onClick={() =>
                          handleDelete(notification.id)
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
