
import type { Course, Lecture, Semester } from "../types";

export interface AttendlyBackup {
  app: "Attendly";
  version: 1;
  exportedAt: string;
  data: {
    courses: Course[];
    lectures: Lecture[];
    semesters: Semester[];
    defaultAttendanceTarget?: number;
  };
}

export function createBackup(
  courses: Course[],
  lectures: Lecture[],
  semesters: Semester[],
  defaultAttendanceTarget = 75
): AttendlyBackup {
  return {
    app: "Attendly",
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      courses,
      lectures,
      semesters,
      defaultAttendanceTarget,
    },
  };
}

export function downloadBackup(backup: AttendlyBackup): void {
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `attendly-backup-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

// Validate individual records
function isValidCourse(course: any): course is Course {
  return (
    typeof course === "object" &&
    course !== null &&
    typeof course.id === "string" &&
    typeof course.name === "string" &&
    typeof course.code === "string" &&
    typeof course.instructor === "string" &&
    typeof course.credits === "number" &&
    typeof course.targetAttendance === "number" &&
    typeof course.color === "string" &&
    typeof course.createdAt === "string" &&
    typeof course.semesterId === "string"
  );
}

function isValidLecture(lecture: any): lecture is Lecture {
  return (
    typeof lecture === "object" &&
    lecture !== null &&
    typeof lecture.id === "string" &&
    typeof lecture.courseId === "string" &&
    typeof lecture.date === "string" &&
    typeof lecture.startTime === "string" &&
    typeof lecture.endTime === "string" &&
    ["PRESENT", "ABSENT", "CANCELLED"].includes(lecture.status) &&
    typeof lecture.createdAt === "string" &&
    (lecture.topic === undefined || typeof lecture.topic === "string") &&
    (lecture.notes === undefined || typeof lecture.notes === "string")
  );
}

function isValidSemester(semester: any): semester is Semester {
  return (
    typeof semester === "object" &&
    semester !== null &&
    typeof semester.id === "string" &&
    typeof semester.name === "string" &&
    typeof semester.startDate === "string" &&
    typeof semester.endDate === "string" &&
    typeof semester.isActive === "boolean"
  );
}

// Validate complete backup
export function validateBackup(
  backup: unknown
): backup is AttendlyBackup {
  if (typeof backup !== "object" || backup === null) {
    return false;
  }

  const data = backup as Record<string, any>;

  if (
    data.app !== "Attendly" ||
    data.version !== 1 ||
    typeof data.exportedAt !== "string" ||
    typeof data.data !== "object" ||
    data.data === null
  ) {
    return false;
  }

  const backupData = data.data;

  if (
    !Array.isArray(backupData.courses) ||
    !Array.isArray(backupData.lectures) ||
    !Array.isArray(backupData.semesters)
  ) {
    return false;
  }

  // Older backups without this field remain valid.
  if (
    backupData.defaultAttendanceTarget !== undefined &&
    (
      !Number.isInteger(backupData.defaultAttendanceTarget) ||
      backupData.defaultAttendanceTarget < 1 ||
      backupData.defaultAttendanceTarget > 100
    )
  ) {
    return false;
  }

  if (
    !backupData.courses.every(isValidCourse) ||
    !backupData.lectures.every(isValidLecture) ||
    !backupData.semesters.every(isValidSemester)
  ) {
    return false;
  }

  // Check that all referenced semesters exist
  const semesterIds = new Set(
    backupData.semesters.map((semester: Semester) => semester.id)
  );

  if (
    !backupData.courses.every((course: Course) =>
      semesterIds.has(course.semesterId)
    )
  ) {
    return false;
  }

  // Check that all referenced courses exist
  const courseIds = new Set(
    backupData.courses.map((course: Course) => course.id)
  );

  if (
    !backupData.lectures.every((lecture: Lecture) =>
      courseIds.has(lecture.courseId)
    )
  ) {
    return false;
  }

  // Check duplicate IDs
  const uniqueCourseIds = new Set(
    backupData.courses.map((course: Course) => course.id)
  );

  const uniqueLectureIds = new Set(
    backupData.lectures.map((lecture: Lecture) => lecture.id)
  );

  const uniqueSemesterIds = new Set(
    backupData.semesters.map((semester: Semester) => semester.id)
  );

  if (
    uniqueCourseIds.size !== backupData.courses.length ||
    uniqueLectureIds.size !== backupData.lectures.length ||
    uniqueSemesterIds.size !== backupData.semesters.length
  ) {
    return false;
  }

  return true;
}
