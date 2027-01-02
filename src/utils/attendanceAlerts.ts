import type { Course, Lecture } from "../types";
import {
  calculateAttendance,
  calculateAdditionalAbsences,
} from "./attendance";

/** Up to and including this percentage, a met target still counts as at risk. */
export const AT_RISK_LIMIT = 85;

export type AttendanceGoalStatus =
  | "NO_DATA"
  | "BELOW_TARGET"
  | "AT_RISK"
  | "ON_TRACK";

export interface AttendanceGoalAlert {
  courseId: string;
  courseName: string;
  attendancePercentage: number;
  targetAttendance: number;
  safeAbsences: number;
  status: AttendanceGoalStatus;
  message: string;
}

export function getAttendanceGoalAlert(
  course: Course,
  lectures: Lecture[]
): AttendanceGoalAlert {
  const courseLectures = lectures.filter(
    (lecture) => lecture.courseId === course.id
  );

  const summary = calculateAttendance(courseLectures);

  const baseAlert = {
    courseId: course.id,
    courseName: course.name,
    attendancePercentage: summary.attendancePercentage,
    targetAttendance: course.targetAttendance,
  };

  if (summary.totalLectures === 0) {
    return {
      ...baseAlert,
      safeAbsences: 0,
      status: "NO_DATA",
      message: "No attendance records available yet.",
    };
  }

  const isBelowTarget =
    summary.attendancePercentage < course.targetAttendance;

  if (isBelowTarget) {
    return {
      ...baseAlert,
      safeAbsences: 0,
      status: "BELOW_TARGET",
      message: `Attendance is below your ${course.targetAttendance}% target.`,
    };
  }

  const safeAbsences = calculateAdditionalAbsences(
    summary.attendedLectures,
    summary.missedLectures,
    course.targetAttendance
  );

  if (summary.attendancePercentage <= AT_RISK_LIMIT) {
    return {
      ...baseAlert,
      safeAbsences,
      status: "AT_RISK",
      message:
        safeAbsences === 0
          ? "You cannot afford another absence without falling below your target."
          : `You can safely miss only ${safeAbsences} more lecture(s).`,
    };
  }

  return {
    ...baseAlert,
    safeAbsences,
    status: "ON_TRACK",
    message: `You can safely miss ${safeAbsences} more lecture(s).`,
  };
}

export function getAllAttendanceGoalAlerts(
  courses: Course[],
  lectures: Lecture[]
): AttendanceGoalAlert[] {
  return courses.map((course) =>
    getAttendanceGoalAlert(course, lectures)
  );
}