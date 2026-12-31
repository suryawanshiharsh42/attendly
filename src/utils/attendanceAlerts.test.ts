
import { describe, it, expect } from "vitest";
import type { Course, Lecture } from "../types";
import {
  getAttendanceGoalAlert,
  getAllAttendanceGoalAlerts,
} from "./attendanceAlerts";

const course: Course = {
  id: "course-1",
  name: "Data Structures",
  code: "CS201",
  instructor: "Test Instructor",
  credits: 4,
  targetAttendance: 75,
  color: "#8275f5",
  createdAt: "2026-01-01T00:00:00.000Z",
  semesterId: "semester-1",
};

function createLecture(
  id: string,
  status: Lecture["status"]
): Lecture {
  return {
    id,
    courseId: course.id,
    date: "2026-12-31",
    startTime: "09:00",
    endTime: "10:00",
    status,
    createdAt: "2026-12-31T00:00:00.000Z",
  };
}

describe("getAttendanceGoalAlert", () => {
  it("returns NO_DATA when there are no lectures", () => {
    const result = getAttendanceGoalAlert(course, []);

    expect(result.status).toBe("NO_DATA");
    expect(result.safeAbsences).toBe(0);
  });

  it("returns BELOW_TARGET when attendance is below target", () => {
    const lectures = [
      createLecture("1", "PRESENT"),
      createLecture("2", "ABSENT"),
      createLecture("3", "ABSENT"),
      createLecture("4", "ABSENT"),
    ];

    const result = getAttendanceGoalAlert(course, lectures);

    expect(result.status).toBe("BELOW_TARGET");
    expect(result.attendancePercentage).toBe(25);
  });

  it("returns AT_RISK when only one absence is safe", () => {
    const lectures = [
      ...Array.from({ length: 10 }, (_, i) =>
        createLecture(`present-${i}`, "PRESENT")
      ),
      createLecture("absent-1", "ABSENT"),
      createLecture("absent-2", "ABSENT"),
    ];

    const result = getAttendanceGoalAlert(course, lectures);

    expect(result.status).toBe("AT_RISK");
    expect(result.safeAbsences).toBe(1);
  });

  it("returns ON_TRACK when multiple absences are safe", () => {
    const lectures = [
      ...Array.from({ length: 10 }, (_, i) =>
        createLecture(`present-${i}`, "PRESENT")
      ),
      createLecture("absent-1", "ABSENT"),
    ];

    const result = getAttendanceGoalAlert(course, lectures);

    expect(result.status).toBe("ON_TRACK");
    expect(result.safeAbsences).toBe(2);
  });

  it("ignores cancelled lectures in attendance calculations", () => {
    const lectures = [
      createLecture("1", "PRESENT"),
      createLecture("2", "PRESENT"),
      createLecture("3", "CANCELLED"),
    ];

    const result = getAttendanceGoalAlert(course, lectures);

    expect(result.attendancePercentage).toBe(100);
    expect(result.status).toBe("AT_RISK");
  });
});

describe("getAllAttendanceGoalAlerts", () => {
  it("returns an alert for every course", () => {
    const secondCourse: Course = {
      ...course,
      id: "course-2",
      name: "Operating Systems",
    };

    const result = getAllAttendanceGoalAlerts(
      [course, secondCourse],
      [createLecture("1", "PRESENT")]
    );

    expect(result).toHaveLength(2);
    expect(result[0].courseName).toBe("Data Structures");
    expect(result[1].courseName).toBe("Operating Systems");
  });
});
