
import { useEffect } from "react";
import type { Course, Lecture } from "../types";
import { getUpcomingLectureReminders } from "../utils/reminders";
import { sendNotification } from "../utils/notifications";
import { getNotificationSettings } from "../utils/notificationSettings";

const REMINDER_LEAD_MINUTES = 15;
const REMINDER_CHECK_INTERVAL = 30_000;

interface UseLectureRemindersProps {
  lectures: Lecture[];
  courses: Course[];
}

export function useLectureReminders({
  lectures,
  courses,
}: UseLectureRemindersProps) {
  useEffect(() => {
    function checkReminders() {
      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        Notification.permission !== "granted"
      ) {
        return;
      }

      const settings = getNotificationSettings();

      if (!settings.lectureRemindersEnabled) {
        return;
      }

      const upcomingReminders = getUpcomingLectureReminders(
        lectures,
        new Date(),
        REMINDER_LEAD_MINUTES
      );

      upcomingReminders.forEach(({ lecture, minutesUntilLecture }) => {
        const reminderKey = [
          "attendly_reminder",
          lecture.id,
          lecture.date,
          lecture.startTime,
        ].join("_");

        let alreadySent = false;

        try {
          alreadySent = localStorage.getItem(reminderKey) === "sent";
        } catch {
          return;
        }

        if (alreadySent) return;

        const course = courses.find(
          (item) => item.id === lecture.courseId
        );

        const courseName = course?.name ?? "Your lecture";

        const sent = sendNotification(
          "Upcoming Lecture Reminder",
          `${courseName} starts in approximately ${minutesUntilLecture} ${
            minutesUntilLecture === 1 ? "minute" : "minutes"
          }.`
        );

        if (sent) {
          try {
            localStorage.setItem(reminderKey, "sent");
          } catch {
            // Notification was sent even if storage is unavailable.
          }
        }
      });
    }

    checkReminders();

    const intervalId = window.setInterval(
      checkReminders,
      REMINDER_CHECK_INTERVAL
    );

    return () => window.clearInterval(intervalId);
  }, [lectures, courses]);
}
