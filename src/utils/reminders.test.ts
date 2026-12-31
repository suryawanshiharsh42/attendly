
import { describe, it, expect } from "vitest";
import type { Lecture } from "../types";
import { getUpcomingLectureReminders } from "./reminders";

function createLecture(
  id: string,
  date: string,
  startTime: string,
  status: Lecture["status"] = "PRESENT"
): Lecture {
  return {
    id,
    courseId: "course-1",
    date,
    startTime,
    endTime: "11:00",
    status,
    createdAt: `${date}T08:00:00.000Z`,
  };
}

describe("getUpcomingLectureReminders", () => {
  const now = new Date(2026, 11, 31, 9, 0, 0);

  it("returns a lecture starting within the reminder window", () => {
    const lectures = [
      createLecture("1", "2026-12-31", "09:10"),
    ];

    const result = getUpcomingLectureReminders(
      lectures,
      now,
      15
    );

    expect(result).toHaveLength(1);
    expect(result[0].minutesUntilLecture).toBe(10);
  });

  it("ignores lectures outside the reminder window", () => {
    const lectures = [
      createLecture("1", "2026-12-31", "09:30"),
    ];

    const result = getUpcomingLectureReminders(
      lectures,
      now,
      15
    );

    expect(result).toHaveLength(0);
  });

  it("ignores lectures that have already started", () => {
    const lectures = [
      createLecture("1", "2026-12-31", "08:50"),
    ];

    const result = getUpcomingLectureReminders(
      lectures,
      now,
      15
    );

    expect(result).toHaveLength(0);
  });

  it("ignores cancelled lectures", () => {
    const lectures = [
      createLecture(
        "1",
        "2026-12-31",
        "09:10",
        "CANCELLED"
      ),
    ];

    const result = getUpcomingLectureReminders(
      lectures,
      now,
      15
    );

    expect(result).toHaveLength(0);
  });

  it("returns reminders in order of closest lecture first", () => {
    const lectures = [
      createLecture("1", "2026-12-31", "09:12"),
      createLecture("2", "2026-12-31", "09:05"),
      createLecture("3", "2026-12-31", "09:10"),
    ];

    const result = getUpcomingLectureReminders(
      lectures,
      now,
      15
    );

    expect(result.map((item) => item.lecture.id)).toEqual([
      "2",
      "3",
      "1",
    ]);
  });

  it("rounds remaining minutes up", () => {
    const lectures = [
      createLecture("1", "2026-12-31", "09:10"),
    ];

    const currentTime = new Date(2026, 11, 31, 9, 5, 30);

    const result = getUpcomingLectureReminders(
      lectures,
      currentTime,
      15
    );

    expect(result[0].minutesUntilLecture).toBe(5);
  });

  it("returns no reminders for an invalid lead time", () => {
    const lectures = [
      createLecture("1", "2026-12-31", "09:10"),
    ];

    expect(
      getUpcomingLectureReminders(lectures, now, -5)
    ).toHaveLength(0);

    expect(
      getUpcomingLectureReminders(lectures, now, NaN)
    ).toHaveLength(0);
  });

  it("includes a lecture starting exactly at the lead-time boundary", () => {
    const lectures = [
      createLecture("1", "2026-12-31", "09:15"),
    ];

    const result = getUpcomingLectureReminders(
      lectures,
      now,
      15
    );

    expect(result).toHaveLength(1);
    expect(result[0].minutesUntilLecture).toBe(15);
  });

  it("does not include a lecture starting at the current time", () => {
    const lectures = [
      createLecture("1", "2026-12-31", "09:00"),
    ];

    const result = getUpcomingLectureReminders(
      lectures,
      now,
      15
    );

    expect(result).toHaveLength(0);
  });
});
