
import type { Lecture } from "../types";

export interface AttendanceStreakSummary {
  currentStreak: number;
  longestStreak: number;
  recentLectures: Lecture[];
}

export function calculateAttendanceStreaks(
  lectures: Lecture[],
  today: string
): AttendanceStreakSummary {
  const completedLectures = lectures
    .filter(
      (lecture) =>
        lecture.date <= today && lecture.status !== "CANCELLED"
    )
    .sort((a, b) =>
      `${a.date} ${a.startTime}`.localeCompare(
        `${b.date} ${b.startTime}`
      )
    );

  let currentStreak = 0;
  let longestStreak = 0;
  let runningStreak = 0;

  for (const lecture of completedLectures) {
    if (lecture.status === "PRESENT") {
      runningStreak++;
      longestStreak = Math.max(longestStreak, runningStreak);
    } else {
      runningStreak = 0;
    }
  }

  for (let i = completedLectures.length - 1; i >= 0; i--) {
    if (completedLectures[i].status === "PRESENT") {
      currentStreak++;
    } else {
      break;
    }
  }

  const recentLectures = [...completedLectures]
    .reverse()
    .slice(0, 5);

  return {
    currentStreak,
    longestStreak,
    recentLectures,
  };
}
