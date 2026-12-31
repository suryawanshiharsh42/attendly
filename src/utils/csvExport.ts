
import type { Course, Lecture } from "../types";
import { calculateAttendance } from "./attendance";

function escapeCsvValue(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);

  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCsv(
  filename: string,
  headers: string[],
  rows: unknown[][]
) {
  const csvContent = [
    headers.map(escapeCsvValue).join(","),
    ...rows.map((row) => row.map(escapeCsvValue).join(",")),
  ].join("\r\n");

  // BOM improves compatibility with Excel.
  const blob = new Blob(["\uFEFF", csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

function getExportDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function exportLectureCsv(
  courses: Course[],
  lectures: Lecture[]
) {
  const courseMap = new Map(
    courses.map((course) => [course.id, course])
  );

  const sortedLectures = [...lectures].sort((a, b) => {
    const dateComparison = a.date.localeCompare(b.date);

    if (dateComparison !== 0) return dateComparison;

    return a.startTime.localeCompare(b.startTime);
  });

  const rows = sortedLectures.map((lecture) => {
    const course = courseMap.get(lecture.courseId);

    return [
      course?.name ?? "Unknown Course",
      course?.code ?? "",
      lecture.date,
      lecture.startTime,
      lecture.endTime,
      lecture.status,
      lecture.topic ?? "",
      lecture.notes ?? "",
    ];
  });

  downloadCsv(
    `attendly-lectures-${getExportDate()}.csv`,
    [
      "Course",
      "Course Code",
      "Date",
      "Start Time",
      "End Time",
      "Status",
      "Topic",
      "Notes",
    ],
    rows
  );
}

export function exportCourseAttendanceCsv(
  courses: Course[],
  lectures: Lecture[]
) {
  const rows = courses.map((course) => {
    const courseLectures = lectures.filter(
      (lecture) => lecture.courseId === course.id
    );

    const summary = calculateAttendance(courseLectures);

    return [
      course.name,
      course.code,
      course.instructor,
      course.targetAttendance,
      summary.totalLectures,
      summary.attendedLectures,
      summary.missedLectures,
      summary.cancelledLectures,
      summary.attendancePercentage.toFixed(2),
    ];
  });

  downloadCsv(
    `attendly-course-attendance-${getExportDate()}.csv`,
    [
      "Course",
      "Course Code",
      "Instructor",
      "Attendance Target (%)",
      "Total Lectures",
      "Attended",
      "Absent",
      "Cancelled",
      "Attendance Percentage (%)",
    ],
    rows
  );
}
