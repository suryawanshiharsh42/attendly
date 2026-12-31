
import type { Course, Lecture, AttendanceStatus } from "../types";

export interface CsvParseResult {
  headers: string[];
  rows: string[][];
  errors: string[];
}

export interface LectureImportRow {
  rowNumber: number;
  lecture?: Omit<Lecture, "id" | "createdAt">;
  error?: string;
}

export interface LectureImportResult {
  validRows: LectureImportRow[];
  invalidRows: LectureImportRow[];
}

export function parseCsv(content: string): CsvParseResult {
  const rows: string[][] = [];
  const errors: string[] = [];

  let currentRow: string[] = [];
  let currentField = "";
  let insideQuotes = false;

  const input = content.replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i++) {
    const character = input[i];

    if (insideQuotes) {
      if (character === '"') {
        if (input[i + 1] === '"') {
          currentField += '"';
          i++;
        } else {
          insideQuotes = false;
        }
      } else {
        currentField += character;
      }
      continue;
    }

    if (character === '"') {
      if (currentField.length !== 0) {
        return {
          headers: [],
          rows: [],
          errors: ["Unexpected quote outside a quoted field."],
        };
      }
      insideQuotes = true;
    } else if (character === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (character === "\n") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else if (character === "\r") {
      if (input[i + 1] === "\n") {
        continue;
      }
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += character;
    }
  }

  if (insideQuotes) {
    return {
      headers: [],
      rows: [],
      errors: ["CSV contains an unclosed quoted field."],
    };
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((row) =>
    row.some((field) => field.trim() !== "")
  );

  if (nonEmptyRows.length === 0) {
    return {
      headers: [],
      rows: [],
      errors: ["CSV file is empty."],
    };
  }

  const headers = nonEmptyRows[0].map((header) =>
    header.trim().toLowerCase()
  );

  const dataRows = nonEmptyRows.slice(1);

  dataRows.forEach((row, index) => {
    if (row.length !== headers.length) {
      errors.push(
        `Row ${index + 2}: Expected ${headers.length} columns but found ${row.length}.`
      );
    }
  });

  return {
    headers,
    rows: dataRows,
    errors,
  };
}

const REQUIRED_HEADERS = [
  "course",
  "course code",
  "date",
  "start time",
  "end time",
  "status",
];

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isValidStatus(value: string): value is AttendanceStatus {
  return ["PRESENT", "ABSENT", "CANCELLED"].includes(value);
}

function findMatchingCourse(
  courseName: string,
  courseCode: string,
  courses: Course[]
): Course | undefined {
  const normalizedName = courseName.trim().toLowerCase();
  const normalizedCode = courseCode.trim().toLowerCase();

  const matches = courses.filter(
    (course) =>
      course.name.trim().toLowerCase() === normalizedName &&
      course.code.trim().toLowerCase() === normalizedCode
  );

  return matches.length === 1 ? matches[0] : undefined;
}

function isDuplicate(
  importedLecture: Omit<Lecture, "id" | "createdAt">,
  existingLectures: Lecture[]
): boolean {
  return existingLectures.some(
    (lecture) =>
      lecture.courseId === importedLecture.courseId &&
      lecture.date === importedLecture.date &&
      lecture.startTime === importedLecture.startTime &&
      lecture.endTime === importedLecture.endTime
  );
}

export function validateLectureCsv(
  parsed: CsvParseResult,
  courses: Course[],
  existingLectures: Lecture[]
): LectureImportResult {
  const validRows: LectureImportRow[] = [];
  const invalidRows: LectureImportRow[] = [];

  // Parser errors unrelated to individual rows are fatal.
  const fatalErrors = parsed.errors.filter(
    (error) => !/^Row \d+:/.test(error)
  );

  if (fatalErrors.length > 0) {
    return {
      validRows,
      invalidRows: fatalErrors.map((error) => ({
        rowNumber: 1,
        error,
      })),
    };
  }

  const missingHeaders = REQUIRED_HEADERS.filter(
    (header) => !parsed.headers.includes(header)
  );

  if (missingHeaders.length > 0) {
    return {
      validRows,
      invalidRows: [
        {
          rowNumber: 1,
          error: `Missing required columns: ${missingHeaders.join(", ")}`,
        },
      ],
    };
  }

  const columnIndex = (header: string) =>
    parsed.headers.indexOf(header);

  const importedKeys = new Set<string>();

  parsed.rows.forEach((row, index) => {
    const rowNumber = index + 2;

    if (row.length !== parsed.headers.length) {
      invalidRows.push({
        rowNumber,
        error: "Incorrect number of columns.",
      });
      return;
    }

    const getValue = (header: string) => {
      const index = columnIndex(header);
      return index === -1 ? "" : (row[index] ?? "").trim();
    };

    const courseName = getValue("course");
    const courseCode = getValue("course code");
    const date = getValue("date");
    const startTime = getValue("start time");
    const endTime = getValue("end time");
    const statusValue = getValue("status").toUpperCase();
    const topic = getValue("topic");
    const notes = getValue("notes");

    if (!courseName || !courseCode) {
      invalidRows.push({
        rowNumber,
        error: "Course name and course code are required.",
      });
      return;
    }

    const course = findMatchingCourse(
      courseName,
      courseCode,
      courses
    );

    if (!course) {
      invalidRows.push({
        rowNumber,
        error: `Course "${courseCode} — ${courseName}" could not be matched uniquely.`,
      });
      return;
    }

    if (!isValidDate(date)) {
      invalidRows.push({
        rowNumber,
        error: "Invalid date. Expected YYYY-MM-DD.",
      });
      return;
    }

    if (!isValidTime(startTime) || !isValidTime(endTime)) {
      invalidRows.push({
        rowNumber,
        error: "Invalid time. Expected HH:mm.",
      });
      return;
    }

    if (endTime <= startTime) {
      invalidRows.push({
        rowNumber,
        error: "End time must be after start time.",
      });
      return;
    }

    if (!isValidStatus(statusValue)) {
      invalidRows.push({
        rowNumber,
        error: "Invalid status. Use PRESENT, ABSENT or CANCELLED.",
      });
      return;
    }

    const lecture: Omit<Lecture, "id" | "createdAt"> = {
      courseId: course.id,
      date,
      startTime,
      endTime,
      status: statusValue,
      topic: topic || undefined,
      notes: notes || undefined,
    };

    const duplicateKey = [
      lecture.courseId,
      lecture.date,
      lecture.startTime,
      lecture.endTime,
    ].join("|");

    if (
      isDuplicate(lecture, existingLectures) ||
      importedKeys.has(duplicateKey)
    ) {
      invalidRows.push({
        rowNumber,
        error: "Duplicate lecture record.",
      });
      return;
    }

    importedKeys.add(duplicateKey);

    validRows.push({
      rowNumber,
      lecture,
    });
  });

  return {
    validRows,
    invalidRows,
  };
}


export function downloadLectureCsvTemplate(): void {
  const headers = [
    "Course",
    "Course Code",
    "Date",
    "Start Time",
    "End Time",
    "Status",
    "Topic",
    "Notes",
  ];

  const exampleRows = [
    [
      "Data Structures",
      "CS201",
      "2026-12-30",
      "09:00",
      "10:00",
      "PRESENT",
      "Binary Trees",
      "Attended lecture",
    ],
    [
      "Data Structures",
      "CS201",
      "2026-12-31",
      "11:00",
      "12:00",
      "ABSENT",
      "Graph Traversal",
      "Personal reason",
    ],
  ];

  const csvContent = [
    headers.join(","),
    ...exampleRows.map((row) =>
      row
        .map((value) => `"${value.replace(/"/g, '""')}"`)
        .join(",")
    ),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "attendly-lecture-template.csv";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
