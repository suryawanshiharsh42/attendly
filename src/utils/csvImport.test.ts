
import { describe, expect, it } from "vitest";
import { parseCsv, validateLectureCsv } from "./csvImport";
import type { Course, Lecture } from "../types";

const courses: Course[] = [
  {
    id: "course-1",
    name: "Data Structures",
    code: "CS201",
    instructor: "Professor A",
    credits: 4,
    targetAttendance: 75,
    color: "#8275f5",
    createdAt: "2026-01-01T00:00:00.000Z",
    semesterId: "semester-1",
  },
];

const existingLectures: Lecture[] = [
  {
    id: "lecture-1",
    courseId: "course-1",
    date: "2026-12-01",
    startTime: "09:00",
    endTime: "10:00",
    status: "PRESENT",
    createdAt: "2026-12-01T10:00:00.000Z",
  },
];

const headers =
  "Course,Course Code,Date,Start Time,End Time,Status,Topic,Notes";

describe("parseCsv", () => {
  it("parses a normal CSV file", () => {
    const result = parseCsv(
      `${headers}\nData Structures,CS201,2026-12-02,09:00,10:00,PRESENT,Trees,`
    );

    expect(result.errors).toHaveLength(0);
    expect(result.headers).toHaveLength(8);
    expect(result.rows).toHaveLength(1);
  });

  it("handles quoted values containing commas", () => {
    const result = parseCsv(
      `${headers}\n"Data Structures",CS201,2026-12-02,09:00,10:00,PRESENT,"Trees, Graphs","Important, revise"`
    );

    expect(result.rows[0][6]).toBe("Trees, Graphs");
    expect(result.rows[0][7]).toBe("Important, revise");
  });

  it("handles escaped double quotes", () => {
    const result = parseCsv(
      `${headers}\nData Structures,CS201,2026-12-02,09:00,10:00,PRESENT,"Trees ""Part 1""",`
    );

    expect(result.rows[0][6]).toBe('Trees "Part 1"');
  });

  it("rejects unclosed quoted fields", () => {
    const result = parseCsv(
      `${headers}\nData Structures,CS201,2026-12-02,09:00,10:00,PRESENT,"Unclosed,`
    );

    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("detects rows with incorrect column counts", () => {
    const result = parseCsv(
      `${headers}\nData Structures,CS201,2026-12-02,09:00,10:00,PRESENT`
    );

    expect(result.errors.length).toBeGreaterThan(0);
  });
});

describe("validateLectureCsv", () => {
  it("accepts a valid lecture record", () => {
    const parsed = parseCsv(
      `${headers}\nData Structures,CS201,2026-12-02,09:00,10:00,PRESENT,Trees,`
    );

    const result = validateLectureCsv(
      parsed,
      courses,
      existingLectures
    );

    expect(result.validRows).toHaveLength(1);
    expect(result.invalidRows).toHaveLength(0);
    expect(result.validRows[0].lecture?.courseId).toBe("course-1");
  });

  it("rejects an unknown course", () => {
    const parsed = parseCsv(
      `${headers}\nUnknown,CS999,2026-12-02,09:00,10:00,PRESENT,Trees,`
    );

    const result = validateLectureCsv(
      parsed,
      courses,
      existingLectures
    );

    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows[0].error).toContain("could not be matched");
  });

  it("rejects an invalid date", () => {
    const parsed = parseCsv(
      `${headers}\nData Structures,CS201,2026-02-30,09:00,10:00,PRESENT,Trees,`
    );

    const result = validateLectureCsv(
      parsed,
      courses,
      existingLectures
    );

    expect(result.invalidRows[0].error).toContain("Invalid date");
  });

  it("rejects an invalid attendance status", () => {
    const parsed = parseCsv(
      `${headers}\nData Structures,CS201,2026-12-02,09:00,10:00,LATE,Trees,`
    );

    const result = validateLectureCsv(
      parsed,
      courses,
      existingLectures
    );

    expect(result.invalidRows[0].error).toContain("Invalid status");
  });

  it("rejects an existing duplicate lecture", () => {
    const parsed = parseCsv(
      `${headers}\nData Structures,CS201,2026-12-01,09:00,10:00,PRESENT,Trees,`
    );

    const result = validateLectureCsv(
      parsed,
      courses,
      existingLectures
    );

    expect(result.validRows).toHaveLength(0);
    expect(result.invalidRows[0].error).toContain("Duplicate");
  });

  it("rejects lectures whose end time is before their start time", () => {
    const parsed = parseCsv(
      `${headers}\nData Structures,CS201,2026-12-02,11:00,10:00,PRESENT,Trees,`
    );

    const result = validateLectureCsv(
      parsed,
      courses,
      existingLectures
    );

    expect(result.invalidRows[0].error).toContain("End time");
  });
});
