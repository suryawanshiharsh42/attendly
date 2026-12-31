
import { useState, type FormEvent } from "react";
import {
  Plus,
  GraduationCap,
  CalendarDays,
  Trash2,
  X,
  CheckCircle2,
} from "lucide-react";

import { useApp } from "../context/AppContext";

export default function Semesters() {
  const {
    semesters,
    courses,
    addSemester,
    updateSemester,
    deleteSemester,
  } = useApp();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState("");

  function resetForm() {
    setName("");
    setStartDate("");
    setEndDate("");
    setIsActive(true);
    setError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!name.trim() || !startDate || !endDate) {
      setError("Please fill in all required fields.");
      return;
    }

    if (endDate <= startDate) {
      setError("End date must be after the start date.");
      return;
    }

    if (isActive) {
      semesters
        .filter((semester) => semester.isActive)
        .forEach((semester) => {
          updateSemester({
            ...semester,
            isActive: false,
          });
        });
    }

    addSemester({
      name: name.trim(),
      startDate,
      endDate,
      isActive,
    });

    resetForm();
    setIsFormOpen(false);
  }

  function handleSetActive(id: string) {
    semesters.forEach((semester) => {
      updateSemester({
        ...semester,
        isActive: semester.id === id,
      });
    });
  }

  return (
    <div className="semesters-page">
      <div className="courses-heading">
        <div>
          <p className="welcome-label">ACADEMIC MANAGEMENT</p>
          <h2>Semesters</h2>
          <p className="welcome-description">
            Organize your academic semesters and courses.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            resetForm();
            setIsFormOpen(true);
          }}
        >
          <Plus size={16} />
          Add Semester
        </button>
      </div>

      <div className="courses-summary">
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Semesters</span>
            <GraduationCap size={19} color="#a99fff" />
          </div>
          <h3>{semesters.length}</h3>
          <p className="stat-description">Created semesters</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Active Semester</span>
            <CheckCircle2 size={19} color="#58d9ae" />
          </div>
          <h3>
            {semesters.find((semester) => semester.isActive)?.name ?? "None"}
          </h3>
          <p className="stat-description">Currently selected semester</p>
        </div>
      </div>

      {semesters.length === 0 ? (
        <div className="courses-empty dashboard-panel">
          <div className="empty-state-icon">
            <GraduationCap size={23} />
          </div>
          <h3>No semesters created yet</h3>
          <p>Create your first semester to start adding courses.</p>
        </div>
      ) : (
        <div className="semesters-list">
          {semesters.map((semester) => {
            const semesterCourses = courses.filter(
              (course) => course.semesterId === semester.id
            );

            return (
              <div className="semester-card" key={semester.id}>
                <div className="semester-card-main">
                  <div className="semester-icon">
                    <GraduationCap size={22} />
                  </div>

                  <div className="semester-information">
                    <div className="semester-title-row">
                      <h3>{semester.name}</h3>

                      {semester.isActive && (
                        <span className="active-semester-badge">
                          Active
                        </span>
                      )}
                    </div>

                    <p>
                      <CalendarDays size={13} />
                      {semester.startDate} — {semester.endDate}
                    </p>

                    <span>
                      {semesterCourses.length}{" "}
                      {semesterCourses.length === 1 ? "course" : "courses"}
                    </span>
                  </div>
                </div>

                <div className="semester-actions">
                  {!semester.isActive && (
                    <button
                      className="secondary-button"
                      onClick={() => handleSetActive(semester.id)}
                    >
                      Set Active
                    </button>
                  )}

                  <button
                    className="course-delete-button"
                    title={`Delete ${semester.name}`}
                    aria-label={`Delete ${semester.name}`}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete ${semester.name}? All its courses and associated lectures will also be deleted.`
                        )
                      ) {
                        deleteSemester(semester.id);
                      }
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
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
              setIsFormOpen(false);
            }
          }}
        >
          <div
            className="course-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="semester-modal-title"
          >
            <div className="modal-heading">
              <div>
                <h2 id="semester-modal-title">Create Semester</h2>
                <p>Set up your academic semester.</p>
              </div>

              <button
                className="modal-close-button"
                onClick={() => setIsFormOpen(false)}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label className="form-label">
                Semester name *
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Semester 4"
                  required
                />
              </label>

              <label className="form-label">
                Start date *
                <input
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  required
                />
              </label>

              <label className="form-label">
                End date *
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                  required
                />
              </label>

              <label className="semester-active-option">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                />
                Set as active semester
              </label>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setIsFormOpen(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  Create Semester
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
