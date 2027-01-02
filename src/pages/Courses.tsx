import { AT_RISK_LIMIT } from "../utils/attendanceAlerts";
import { useState, type FormEvent } from "react";
import {
  BookOpen,
  Plus,
  GraduationCap,
  X,
  Trash2,
  Pencil,
  TrendingUp,
  TrendingDown,
  Target,
} from "lucide-react";

import { useApp } from "../context/AppContext";
import type { Course } from "../types";
import {
  calculateAttendance,
  calculateAdditionalAbsences,
  calculateLecturesToAttend,
} from "../utils/attendance";

const courseColors = [
  "#8275f5",
  "#4cceac",
  "#e9b75a",
  "#ee6c79",
  "#55a6e8",
  "#d17be8",
];

export default function Courses() {
  const {
    courses,
    lectures,
    semesters,
    addCourse,
    updateCourse,
    deleteCourse,
    defaultAttendanceTarget,
  } = useApp();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(
    null
  );

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [instructor, setInstructor] = useState("");
  const [credits, setCredits] = useState("4");
  const [targetAttendance, setTargetAttendance] = useState(
    String(defaultAttendanceTarget)
  );
  const [color, setColor] = useState(courseColors[0]);
  const [semesterId, setSemesterId] = useState("");

  const [error, setError] = useState("");

  const activeSemesters = semesters;

  function resetForm() {
    setName("");
    setCode("");
    setInstructor("");
    setCredits("4");
    setTargetAttendance(String(defaultAttendanceTarget));
    setColor(courseColors[0]);
    setSemesterId("");
    setEditingCourseId(null);
    setError("");
  }

  function closeForm() {
    setIsFormOpen(false);
    resetForm();
  }

  function openAddForm() {
    resetForm();
    setIsFormOpen(true);
  }

  function openEditForm(course: Course) {
    setEditingCourseId(course.id);
    setName(course.name);
    setCode(course.code);
    setInstructor(course.instructor);
    setCredits(String(course.credits));
    setTargetAttendance(String(course.targetAttendance));
    setColor(course.color);
    setSemesterId(course.semesterId);
    setError("");
    setIsFormOpen(true);
  }

  function handleSaveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!name.trim() || !code.trim()) {
      setError("Please enter the course name and course code.");
      return;
    }

    if (!semesterId) {
      setError("Please select a semester.");
      return;
    }

    const creditValue = Number(credits);
    const targetValue = Number(targetAttendance);

    if (
      !Number.isInteger(creditValue) ||
      creditValue < 1 ||
      creditValue > 10
    ) {
      setError("Credits must be between 1 and 10.");
      return;
    }

    if (
      !Number.isFinite(targetValue) ||
      targetValue < 1 ||
      targetValue > 100
    ) {
      setError("Attendance target must be between 1% and 100%.");
      return;
    }

    const courseDetails = {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      instructor: instructor.trim(),
      credits: creditValue,
      targetAttendance: targetValue,
      color,
      semesterId,
    };

    if (editingCourseId) {
      const existingCourse = courses.find(
        (course) => course.id === editingCourseId
      );

      if (!existingCourse) {
        setError("This course could not be found. Please try again.");
        return;
      }

      updateCourse({
        ...existingCourse,
        ...courseDetails,
      });
    } else {
      addCourse(courseDetails);
    }

    closeForm();
  }

  return (
    <div className="courses-page">
      <div className="courses-heading">
        <div>
          <p className="welcome-label">ACADEMIC MANAGEMENT</p>
          <h2>My Courses</h2>
          <p className="welcome-description">
            Manage your subjects and monitor attendance.
          </p>
        </div>

        <button className="primary-button" onClick={openAddForm}>
          <Plus size={16} />
          Add Course
        </button>
      </div>

      <div className="courses-summary">
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Courses</span>
            <BookOpen size={19} color="#a99fff" />
          </div>
          <h3>{courses.length}</h3>
          <p className="stat-description">Your registered subjects</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Semesters</span>
            <GraduationCap size={19} color="#58d9ae" />
          </div>
          <h3>{semesters.length}</h3>
          <p className="stat-description">Academic semesters</p>
        </div>
      </div>

      {courses.length === 0 ? (
        <div className="courses-empty dashboard-panel">
          <div className="empty-state-icon">
            <BookOpen size={23} />
          </div>
          <h3>No courses added yet</h3>
          <p>
            Add your subjects to start tracking your attendance.
          </p>
        </div>
      ) : (
        <div className="courses-list">
          {courses.map((course) => {
            const semester = semesters.find(
              (item) => item.id === course.semesterId
            );

            const courseLectures = lectures.filter(
              (lecture) => lecture.courseId === course.id
            );

            const attendance = calculateAttendance(courseLectures);

            const safeBunks = calculateAdditionalAbsences(
              attendance.attendedLectures,
              attendance.missedLectures,
              course.targetAttendance
            );

            const lecturesToAttend = calculateLecturesToAttend(
              attendance.attendedLectures,
              attendance.missedLectures,
              course.targetAttendance
            );

            const hasAttendance = attendance.totalLectures > 0;

            let attendanceStatus = "No data";
            let statusClass = "no-data";

            if (hasAttendance) {
              if (
                attendance.attendancePercentage <
                course.targetAttendance
              ) {
                attendanceStatus = "Below target";
                statusClass = "below-target";
              } else if (attendance.attendancePercentage <= AT_RISK_LIMIT) {
                attendanceStatus = "At risk";
                statusClass = "at-risk";
              } else {
                attendanceStatus = "On track";
                statusClass = "on-track";
              }
            }

            return (
              <div className="course-card" key={course.id}>
                <div
                  className="course-color"
                  style={{ backgroundColor: course.color }}
                />

                <div className="course-information">
                  <h3>{course.name}</h3>
                  <p>{course.code}</p>
                  <span>
                    {course.instructor || "No instructor specified"}
                  </span>
                  {semester && (
                    <span className="course-semester">
                      {semester.name}
                    </span>
                  )}
                </div>

                <div className="course-credits">
                  <strong>{course.credits}</strong>
                  <span>Credits</span>
                </div>

                <div className="course-target">
                  <strong>{course.targetAttendance}%</strong>
                  <span>Target</span>
                </div>

                <button
                  className="course-delete-button"
                  title={`Edit ${course.name}`}
                  aria-label={`Edit ${course.name}`}
                  onClick={() => openEditForm(course)}
                >
                  <Pencil size={17} />
                </button>

                <button
                  className="course-delete-button"
                  title={`Delete ${course.name}`}
                  aria-label={`Delete ${course.name}`}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete ${course.name}? Its lecture records will also be deleted.`
                      )
                    ) {
                      deleteCourse(course.id);
                    }
                  }}
                >
                  <Trash2 size={17} />
                </button>

                {/* Attendance predictions */}
                <div className="course-attendance-predictions">
                  <div className="course-prediction-heading">
                    <div>
                      <Target size={17} />
                      <span>Attendance Insights</span>
                    </div>

                    <span className={`attendance-status-badge ${statusClass}`}>
                      {attendanceStatus}
                    </span>
                  </div>

                  <div className="course-attendance-progress">
                    <div className="course-attendance-progress-label">
                      <span>Current attendance</span>
                      <strong>
                        {hasAttendance
                          ? `${attendance.attendancePercentage.toFixed(1)}%`
                          : "No records"}
                      </strong>
                    </div>

                    <div className="course-attendance-track">
                      <div
                        className="course-attendance-fill"
                        style={{
                          width: `${Math.min(
                            attendance.attendancePercentage,
                            100
                          )}%`,
                          backgroundColor:
                            attendance.attendancePercentage >=
                            course.targetAttendance
                              ? "var(--success)"
                              : "var(--danger)",
                        }}
                      />
                    </div>
                  </div>

                  <div className="course-prediction-grid">
                    <div className="course-prediction-item">
                      <div className="prediction-icon safe-bunks-icon">
                        <TrendingDown size={17} />
                      </div>

                      <div>
                        <strong>
                          {hasAttendance ? safeBunks : "—"}
                        </strong>
                        <span>Safe Bunks</span>
                      </div>
                    </div>

                    <div className="course-prediction-item">
                      <div className="prediction-icon attend-icon">
                        <TrendingUp size={17} />
                      </div>

                      <div>
                        <strong>
                          {hasAttendance
                            ? lecturesToAttend === 0
                              ? "0"
                              : lecturesToAttend === -1
                                ? "—"
                                : lecturesToAttend
                            : "—"}
                        </strong>
                        <span>Lectures to Attend</span>
                      </div>
                    </div>
                  </div>

                  <p className="course-prediction-note">
                    {hasAttendance
                      ? attendance.attendancePercentage <
                        course.targetAttendance
                        ? lecturesToAttend === -1
                          ? "Your target is 100%. Existing absences cannot be recovered."
                          : `Attend the next ${lecturesToAttend} lectures consecutively to reach your target.`
                        : `You can miss ${safeBunks} more lecture${safeBunks === 1 ? "" : "s"} and stay at or above your target.`
                      : "Record your first lecture to see attendance predictions."}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {isFormOpen && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <div
            className="course-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-modal-title"
          >
            <div className="modal-heading">
              <div>
                <h2 id="course-modal-title">
                  {editingCourseId ? "Edit Course" : "Add New Course"}
                </h2>
                <p>
                  {editingCourseId
                    ? "Update your subject details."
                    : "Enter the details of your subject."}
                </p>
              </div>

              <button
                className="modal-close-button"
                onClick={closeForm}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            {activeSemesters.length === 0 ? (
              <div className="semester-warning">
                <GraduationCap size={25} />
                <h3>No semester available</h3>
                <p>
                  You need to create a semester before adding a course.
                  Please create one from the Semesters page.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveCourse}>
                <label className="form-label">
                  Course name *
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Data Structures and Algorithms"
                    required
                  />
                </label>

                <label className="form-label">
                  Course code *
                  <input
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    placeholder="e.g. IT257"
                    required
                  />
                </label>

                <label className="form-label">
                  Instructor
                  <input
                    value={instructor}
                    onChange={(event) =>
                      setInstructor(event.target.value)
                    }
                    placeholder="Instructor name"
                  />
                </label>

                <div className="form-two-columns">
                  <label className="form-label">
                    Credits
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={credits}
                      onChange={(event) =>
                        setCredits(event.target.value)
                      }
                      required
                    />
                  </label>

                  <label className="form-label">
                    Attendance target (%)
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={targetAttendance}
                      onChange={(event) =>
                        setTargetAttendance(event.target.value)
                      }
                      required
                    />
                  </label>
                </div>

                <label className="form-label">
                  Semester *
                  <select
                    value={semesterId}
                    onChange={(event) =>
                      setSemesterId(event.target.value)
                    }
                    required
                  >
                    <option value="">Select semester</option>
                    {activeSemesters.map((semester) => (
                      <option key={semester.id} value={semester.id}>
                        {semester.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="form-label">
                  Course color
                  <div className="color-picker">
                    {courseColors.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className={`color-option ${
                          color === item ? "selected" : ""
                        }`}
                        style={{ backgroundColor: item }}
                        onClick={() => setColor(item)}
                        aria-label={`Select color ${item}`}
                        aria-pressed={color === item}
                      />
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}

                <div className="modal-actions">
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={closeForm}
                  >
                    Cancel
                  </button>

                  <button type="submit" className="primary-button">
                    {editingCourseId ? "Save Changes" : "Add Course"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}