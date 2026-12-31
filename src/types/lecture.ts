export type AttendanceStatus =
  | "PRESENT"
  | "ABSENT"
  | "CANCELLED";

export interface Lecture {
  id: string;
  courseId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: AttendanceStatus;
  topic?: string;
  notes?: string;
  createdAt: string;
}