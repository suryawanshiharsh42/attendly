
import type { Lecture } from "../types";

export interface LectureReminder {
  lecture: Lecture;
  minutesUntilLecture: number;
}

export function getUpcomingLectureReminders(
  lectures: Lecture[],
  now: Date,
  leadMinutes = 15
): LectureReminder[] {
  if (!Number.isFinite(leadMinutes) || leadMinutes < 0) {
    return [];
  }

  return lectures
    .filter((lecture) => {
      if (lecture.status === "CANCELLED") {
        return false;
      }

      const [year, month, day] = lecture.date.split("-").map(Number);
      const [hours, minutes] = lecture.startTime.split(":").map(Number);

      const lectureDate = new Date(
        year,
        month - 1,
        day,
        hours,
        minutes,
        0,
        0
      );

      const timeUntilLecture =
        lectureDate.getTime() - now.getTime();

      const minutesUntilLecture = timeUntilLecture / 60000;

      return (
        minutesUntilLecture > 0 &&
        minutesUntilLecture <= leadMinutes
      );
    })
    .map((lecture) => {
      const [year, month, day] = lecture.date.split("-").map(Number);
      const [hours, minutes] = lecture.startTime.split(":").map(Number);

      const lectureDate = new Date(
        year,
        month - 1,
        day,
        hours,
        minutes,
        0,
        0
      );

      return {
        lecture,
        minutesUntilLecture: Math.ceil(
          (lectureDate.getTime() - now.getTime()) / 60000
        ),
      };
    })
    .sort(
      (a, b) =>
        a.minutesUntilLecture - b.minutesUntilLecture
    );
}
