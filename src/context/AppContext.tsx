
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { Course, Lecture, Semester } from "../types";
import { loadData, saveData } from "../utils/storage";

interface AppContextType {
  courses: Course[];
  lectures: Lecture[];
  semesters: Semester[];

  defaultAttendanceTarget: number;
  setDefaultAttendanceTarget: (target: number) => void;

  replaceAllData: (data: {
    courses: Course[];
    lectures: Lecture[];
    semesters: Semester[];
  }) => void;

  addCourse: (course: Omit<Course, "id" | "createdAt">) => void;
  updateCourse: (course: Course) => void;
  deleteCourse: (id: string) => void;

  addLecture: (lecture: Omit<Lecture, "id" | "createdAt">) => void;
  addLectures: (
    lectures: Omit<Lecture, "id" | "createdAt">[]
  ) => void;
  updateLecture: (lecture: Lecture) => void;
  deleteLecture: (id: string) => void;

  addSemester: (semester: Omit<Semester, "id">) => void;
  updateSemester: (semester: Semester) => void;
  deleteSemester: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  courses: "attendly_courses",
  lectures: "attendly_lectures",
  semesters: "attendly_semesters",
  defaultAttendanceTarget: "attendly_default_attendance_target",
};

interface AppProviderProps {
  children: ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  const [courses, setCourses] = useState<Course[]>(() =>
    loadData(STORAGE_KEYS.courses, [])
  );

  const [lectures, setLectures] = useState<Lecture[]>(() =>
    loadData(STORAGE_KEYS.lectures, [])
  );

  const [semesters, setSemesters] = useState<Semester[]>(() =>
    loadData(STORAGE_KEYS.semesters, [])
  );

  const [defaultAttendanceTarget, setDefaultAttendanceTarget] =
    useState<number>(() =>
      loadData(STORAGE_KEYS.defaultAttendanceTarget, 75)
    );

  useEffect(() => {
    saveData(STORAGE_KEYS.courses, courses);
  }, [courses]);

  useEffect(() => {
    saveData(STORAGE_KEYS.lectures, lectures);
  }, [lectures]);

  useEffect(() => {
    saveData(STORAGE_KEYS.semesters, semesters);
  }, [semesters]);

  useEffect(() => {
    saveData(
      STORAGE_KEYS.defaultAttendanceTarget,
      defaultAttendanceTarget
    );
  }, [defaultAttendanceTarget]);

  function replaceAllData(data: {
    courses: Course[];
    lectures: Lecture[];
    semesters: Semester[];
  }) {
    setCourses(data.courses);
    setLectures(data.lectures);
    setSemesters(data.semesters);
  }

  function addCourse(course: Omit<Course, "id" | "createdAt">) {
    const newCourse: Course = {
      ...course,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    setCourses((previous) => [...previous, newCourse]);
  }

  function updateCourse(course: Course) {
    setCourses((previous) =>
      previous.map((item) =>
        item.id === course.id ? course : item
      )
    );
  }

  function deleteCourse(id: string) {
    setCourses((previous) =>
      previous.filter((course) => course.id !== id)
    );

    setLectures((previous) =>
      previous.filter((lecture) => lecture.courseId !== id)
    );
  }

  function addLecture(lecture: Omit<Lecture, "id" | "createdAt">) {
    const newLecture: Lecture = {
      ...lecture,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    setLectures((previous) => [...previous, newLecture]);
  }

  // Add multiple lectures in one state update.
  function addLectures(
    lectureEntries: Omit<Lecture, "id" | "createdAt">[]
  ) {
    const newLectures: Lecture[] = lectureEntries.map((lecture) => ({
      ...lecture,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    }));

    setLectures((previous) => [...previous, ...newLectures]);
  }

  function updateLecture(lecture: Lecture) {
    setLectures((previous) =>
      previous.map((item) =>
        item.id === lecture.id ? lecture : item
      )
    );
  }

  function deleteLecture(id: string) {
    setLectures((previous) =>
      previous.filter((lecture) => lecture.id !== id)
    );
  }

  function addSemester(semester: Omit<Semester, "id">) {
    const newSemester: Semester = {
      ...semester,
      id: crypto.randomUUID(),
    };

    setSemesters((previous) => [...previous, newSemester]);
  }

  function updateSemester(semester: Semester) {
    setSemesters((previous) =>
      previous.map((item) =>
        item.id === semester.id ? semester : item
      )
    );
  }

  function deleteSemester(id: string) {
    const courseIds = courses
      .filter((course) => course.semesterId === id)
      .map((course) => course.id);

    setSemesters((previous) =>
      previous.filter((semester) => semester.id !== id)
    );

    setCourses((previous) =>
      previous.filter((course) => course.semesterId !== id)
    );

    setLectures((previous) =>
      previous.filter(
        (lecture) => !courseIds.includes(lecture.courseId)
      )
    );
  }

  return (
    <AppContext.Provider
      value={{
        courses,
        lectures,
        semesters,

        defaultAttendanceTarget,
        setDefaultAttendanceTarget,

        replaceAllData,

        addCourse,
        updateCourse,
        deleteCourse,

        addLecture,
        addLectures,
        updateLecture,
        deleteLecture,

        addSemester,
        updateSemester,
        deleteSemester,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useApp must be used inside AppProvider");
  }

  return context;
}
