
import { describe, it, expect } from "vitest";
import {
  calculateAttendance,
  calculateAdditionalAbsences,
  calculateLecturesToAttend,
} from "./attendance";

describe("Attendance calculations", () => {
  it("calculates attendance correctly", () => {
    const summary = calculateAttendance([
      {
        id: "1",
        courseId: "c1",
        date: "2026-12-01",
        startTime: "09:00",
        endTime: "10:00",
        status: "PRESENT",
        createdAt: "2026-12-01",
      },
      {
        id: "2",
        courseId: "c1",
        date: "2026-12-02",
        startTime: "09:00",
        endTime: "10:00",
        status: "ABSENT",
        createdAt: "2026-12-02",
      },
      {
        id: "3",
        courseId: "c1",
        date: "2026-12-03",
        startTime: "09:00",
        endTime: "10:00",
        status: "CANCELLED",
        createdAt: "2026-12-03",
      },
    ]);

    expect(summary.totalLectures).toBe(2);
    expect(summary.attendedLectures).toBe(1);
    expect(summary.missedLectures).toBe(1);
    expect(summary.cancelledLectures).toBe(1);
    expect(summary.attendancePercentage).toBe(50);
  });

  it("calculates additional permissible absences", () => {
    expect(
      calculateAdditionalAbsences(32, 8, 75)
    ).toBe(2);
  });

  it("calculates lectures needed to reach target", () => {
    expect(
      calculateLecturesToAttend(32, 8, 85)
    ).toBe(14);
  });

  it("returns zero for empty attendance", () => {
    expect(calculateAttendance([]).attendancePercentage).toBe(0);
  });
});
