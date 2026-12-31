
import type { Lecture } from "../types";

export interface AttendanceSummary {
  totalLectures: number;
  attendedLectures: number;
  missedLectures: number;
  cancelledLectures: number;
  attendancePercentage: number;
}

export function calculateAttendance(
  lectures: Lecture[]
): AttendanceSummary {
  const attendedLectures = lectures.filter(
    (lecture) => lecture.status === "PRESENT"
  ).length;

  const missedLectures = lectures.filter(
    (lecture) => lecture.status === "ABSENT"
  ).length;

  const cancelledLectures = lectures.filter(
    (lecture) => lecture.status === "CANCELLED"
  ).length;

  const totalLectures = attendedLectures + missedLectures;

  const attendancePercentage =
    totalLectures === 0
      ? 0
      : (attendedLectures / totalLectures) * 100;

  return {
    totalLectures,
    attendedLectures,
    missedLectures,
    cancelledLectures,
    attendancePercentage: Number(
      attendancePercentage.toFixed(2)
    ),
  };
}

export function calculateAdditionalAbsences(
  attended: number,
  missed: number,
  target: number
): number {
  if (target <= 0 || target > 100) {
    throw new Error("Target must be between 0 and 100.");
  }

  if (attended + missed === 0) {
    return 0;
  }

  const currentAttendance = attended / (attended + missed);

  if (currentAttendance < target / 100) {
    return 0;
  }

  if (target === 100) {
    return 0;
  }

  const maximumAbsences =
    attended / (target / 100) - attended - missed;

  return Math.max(0, Math.floor(maximumAbsences + 1e-10));
}

export function calculateLecturesToAttend(
  attended: number,
  missed: number,
  target: number
): number {
  if (target < 0 || target > 100) {
    throw new Error("Target must be between 0 and 100.");
  }

  const total = attended + missed;

  if (total === 0 || target === 0) {
    return 0;
  }

  const currentAttendance = attended / total;

  if (currentAttendance >= target / 100) {
    return 0;
  }

  if (target === 100) {
    return -1;
  }

  const required =
    (target / 100 * total - attended) /
    (1 - target / 100);

  return Math.ceil(required - 1e-10);
}
