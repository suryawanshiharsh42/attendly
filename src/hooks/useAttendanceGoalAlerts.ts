
import { useEffect } from "react";
import type { Course, Lecture } from "../types";
import { getAllAttendanceGoalAlerts } from "../utils/attendanceAlerts";
import { sendNotification } from "../utils/notifications";
import { getNotificationSettings } from "../utils/notificationSettings";

const ALERT_CHECK_INTERVAL = 30_000;

interface UseAttendanceGoalAlertsProps {
  courses: Course[];
  lectures: Lecture[];
}

export function useAttendanceGoalAlerts({
  courses,
  lectures,
}: UseAttendanceGoalAlertsProps) {
  useEffect(() => {
    function checkAttendanceGoals() {
      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        Notification.permission !== "granted"
      ) {
        return;
      }

      const settings = getNotificationSettings();

      if (!settings.attendanceAlertsEnabled) {
        return;
      }

      const alerts = getAllAttendanceGoalAlerts(courses, lectures);

      alerts.forEach((alert) => {
        if (alert.status === "NO_DATA") {
          return;
        }

        const storageKey = `attendly_goal_status_${alert.courseId}`;

        let previousStatus: string | null = null;

        try {
          previousStatus = localStorage.getItem(storageKey);
        } catch {
          return;
        }

        if (previousStatus === null) {
          try {
            localStorage.setItem(storageKey, alert.status);
          } catch {
            // Continue if localStorage is unavailable.
          }
          return;
        }

        if (previousStatus === alert.status) {
          return;
        }

        let title = "";
        let body = "";
        let notificationType:
          | "ATTENDANCE_WARNING"
          | "ATTENDANCE_RECOVERED"
          | "ATTENDANCE_BELOW_TARGET" = "ATTENDANCE_WARNING";

        if (alert.status === "BELOW_TARGET") {
          title = "Attendance Below Target";
          body = `${alert.courseName}: Your attendance is ${alert.attendancePercentage}%, below your ${alert.targetAttendance}% target.`;
          notificationType = "ATTENDANCE_BELOW_TARGET";
        } else if (alert.status === "AT_RISK") {
          title = "Attendance Warning";
          body = `${alert.courseName}: You can safely miss only ${alert.safeAbsences} more lecture(s).`;
          notificationType = "ATTENDANCE_WARNING";
        } else if (alert.status === "ON_TRACK") {
          if (
            previousStatus === "BELOW_TARGET" ||
            previousStatus === "AT_RISK"
          ) {
            title = "Attendance Goal Recovered!";
            body = `${alert.courseName}: Your attendance is back on track at ${alert.attendancePercentage}%.`;
            notificationType = "ATTENDANCE_RECOVERED";
          }
        }

        if (title && body) {
          const sent = sendNotification(
            title,
            body,
            notificationType
          );

          if (!sent) {
            return;
          }
        }

        try {
          localStorage.setItem(storageKey, alert.status);
        } catch {
          // Continue if localStorage is unavailable.
        }
      });
    }

    checkAttendanceGoals();

    const intervalId = window.setInterval(
      checkAttendanceGoals,
      ALERT_CHECK_INTERVAL
    );

    return () => {
      window.clearInterval(intervalId);
    };
  }, [courses, lectures]);
}
