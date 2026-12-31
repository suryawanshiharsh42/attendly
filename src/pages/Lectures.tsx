
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Plus,
  CalendarDays,
  Clock,
  BookOpen,
  CheckCircle2,
  XCircle,
  Ban,
  X,
  Trash2,
  Pencil,
  Search,
  SlidersHorizontal,
  Upload,
  FileSpreadsheet,
  AlertCircle,
  Download,
  BarChart3,
} from "lucide-react";

import { useApp } from "../context/AppContext";
import type { AttendanceStatus } from "../types";
import {
  parseCsv,
  validateLectureCsv,
  downloadLectureCsvTemplate,
  type LectureImportResult,
} from "../utils/csvImport";
import { exportLectureCsv } from "../utils/csvExport";

interface LecturesProps {
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
}

export default function Lectures({
  isModalOpen,
  setIsModalOpen,
}: LecturesProps) {
  const {
    courses,
    lectures,
    addLecture,
    addLectures,
    updateLecture,
    deleteLecture,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editingLectureId, setEditingLectureId] = useState<string | null>(null);
  const [courseId, setCourseId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [status, setStatus] = useState<AttendanceStatus>("PRESENT");
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [sortOrder, setSortOrder] = useState("NEWEST");

  const [startDateFilter, setStartDateFilter] = useState("");
  const [endDateFilter, setEndDateFilter] = useState("");

  const [importResult, setImportResult] =
    useState<LectureImportResult | null>(null);
  const [importError, setImportError] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    function handleOpenLecture() {
      setIsModalOpen(true);
    }

    window.addEventListener("attendly:open-lecture", handleOpenLecture);

    return () => {
      window.removeEventListener("attendly:open-lecture", handleOpenLecture);
    };
  }, [setIsModalOpen]);

  function resetForm() {
    setEditingLectureId(null);
    setCourseId("");
    setDate(new Date().toISOString().slice(0, 10));
    setStartTime("09:00");
    setEndTime("10:00");
    setStatus("PRESENT");
    setTopic("");
    setNotes("");
  }

  function closeModal() {
    setIsModalOpen(false);
    resetForm();
  }

  function openAddModal() {
    resetForm();
    setIsModalOpen(true);
  }

  function openEditModal(lecture: (typeof lectures)[number]) {
    setEditingLectureId(lecture.id);
    setCourseId(lecture.courseId);
    setDate(lecture.date);
    setStartTime(lecture.startTime);
    setEndTime(lecture.endTime);
    setStatus(lecture.status);
    setTopic(lecture.topic ?? "");
    setNotes(lecture.notes ?? "");
    setIsModalOpen(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!courseId || !date || !startTime || !endTime) {
      alert("Please fill in all required fields.");
      return;
    }

    if (endTime <= startTime) {
      alert("End time must be after start time.");
      return;
    }

    const lectureDetails = {
      courseId,
      date,
      startTime,
      endTime,
      status,
      topic: topic.trim() || undefined,
      notes: notes.trim() || undefined,
    };

    if (editingLectureId) {
      const existingLecture = lectures.find(
        (lecture) => lecture.id === editingLectureId
      );

      if (!existingLecture) {
        alert("Lecture could not be found.");
        return;
      }

      updateLecture({
        ...existingLecture,
        ...lectureDetails,
      });
    } else {
      addLecture(lectureDetails);
    }

    closeModal();
  }

  function getCourseName(id: string) {
    return courses.find((course) => course.id === id)?.name ?? "Unknown course";
  }

  function getStatusIcon(lectureStatus: AttendanceStatus) {
    switch (lectureStatus) {
      case "PRESENT":
        return <CheckCircle2 size={17} />;
      case "ABSENT":
        return <XCircle size={17} />;
      case "CANCELLED":
        return <Ban size={17} />;
    }
  }

  async function handleCsvFile(event: FormEvent<HTMLInputElement>) {
    const file = (event.target as HTMLInputElement).files?.[0];

    if (!file) return;

    setImportError("");
    setImportResult(null);
    setIsImporting(true);

    try {
      if (!file.name.toLowerCase().endsWith(".csv")) {
        setImportError("Please select a CSV file.");
        return;
      }

      const content = await file.text();
      const parsed = parseCsv(content);
      const result = validateLectureCsv(parsed, courses, lectures);

      setImportResult(result);
    } catch {
      setImportError("Unable to read this file. Please try another CSV file.");
    } finally {
      setIsImporting(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function importValidLectures() {
    if (!importResult || importResult.validRows.length === 0) return;

    const confirmed = window.confirm(
      `Import ${importResult.validRows.length} valid lecture(s)? Invalid rows will be skipped.`
    );

    if (!confirmed) return;

    const newLectures = importResult.validRows
      .map((row) => row.lecture)
      .filter(
        (lecture): lecture is NonNullable<typeof lecture> =>
          lecture !== undefined
      );

    addLectures(newLectures);

    setImportResult(null);
    setImportError("");

    alert(`${newLectures.length} lecture(s) imported successfully.`);
  }

  function closeImportPreview() {
    setImportResult(null);
    setImportError("");
  }

  const filteredLectures = lectures.filter((lecture) => {
    const course = courses.find((item) => item.id === lecture.courseId);
    const query = searchQuery.toLowerCase().trim();

    const matchesSearch =
      !query ||
      course?.name.toLowerCase().includes(query) ||
      course?.code.toLowerCase().includes(query) ||
      lecture.topic?.toLowerCase().includes(query) ||
      lecture.notes?.toLowerCase().includes(query);

    const matchesCourse =
      selectedCourse === "ALL" || lecture.courseId === selectedCourse;

    const matchesStatus =
      selectedStatus === "ALL" || lecture.status === selectedStatus;

    const matchesStartDate =
      !startDateFilter || lecture.date >= startDateFilter;

    const matchesEndDate =
      !endDateFilter || lecture.date <= endDateFilter;

    return (
      matchesSearch &&
      matchesCourse &&
      matchesStatus &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  const sortedLectures = [...filteredLectures].sort((a, b) => {
    const comparison = `${a.date} ${a.startTime}`.localeCompare(
      `${b.date} ${b.startTime}`
    );

    return sortOrder === "NEWEST" ? -comparison : comparison;
  });

  // Statistics are calculated from the currently filtered lectures.
  const lectureStats = {
    total: sortedLectures.length,
    present: sortedLectures.filter(
      (lecture) => lecture.status === "PRESENT"
    ).length,
    absent: sortedLectures.filter(
      (lecture) => lecture.status === "ABSENT"
    ).length,
    cancelled: sortedLectures.filter(
      (lecture) => lecture.status === "CANCELLED"
    ).length,
  };

  function exportVisibleLectures() {
    if (sortedLectures.length === 0) return;

    exportLectureCsv(courses, sortedLectures);
  }

  function clearFilters() {
    setSearchQuery("");
    setSelectedCourse("ALL");
    setSelectedStatus("ALL");
    setSortOrder("NEWEST");
    setStartDateFilter("");
    setEndDateFilter("");
  }

  const hasActiveFilters =
    searchQuery !== "" ||
    selectedCourse !== "ALL" ||
    selectedStatus !== "ALL" ||
    sortOrder !== "NEWEST" ||
    startDateFilter !== "" ||
    endDateFilter !== "";

  const invalidDateRange =
    startDateFilter !== "" &&
    endDateFilter !== "" &&
    startDateFilter > endDateFilter;

  return (
    <section className="lectures-page">
      <div className="courses-heading">
        <div>
          <p className="welcome-label">ATTENDANCE MANAGEMENT</p>
          <h2>Lecture History</h2>
          <p>Record and review your individual lectures.</p>
        </div>

        <div className="lecture-header-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={handleCsvFile}
          />

          <button
            type="button"
            className="secondary-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting || courses.length === 0}
          >
            <Upload size={17} />
            {isImporting ? "Reading CSV..." : "Import CSV"}
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={downloadLectureCsvTemplate}
          >
            <Download size={17} />
            Download Template
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={exportVisibleLectures}
            disabled={sortedLectures.length === 0 || invalidDateRange}
          >
            <FileSpreadsheet size={17} />
            Export Visible ({sortedLectures.length})
          </button>

          <button
            className="primary-button"
            onClick={openAddModal}
            disabled={courses.length === 0}
          >
            <Plus size={18} />
            Add Lecture
          </button>
        </div>
      </div>

      {importError && (
        <div className="csv-import-error">
          <AlertCircle size={18} />
          {importError}
        </div>
      )}

      {importResult && (
        <div className="csv-import-preview">
          <div className="csv-import-heading">
            <div>
              <h3>
                <FileSpreadsheet size={20} />
                CSV Import Preview
              </h3>
              <p>Review the records before importing them.</p>
            </div>

            <button
              type="button"
              className="modal-close"
              onClick={closeImportPreview}
              aria-label="Close import preview"
            >
              <X size={19} />
            </button>
          </div>

          <div className="csv-import-summary">
            <div>
              <strong>{importResult.validRows.length}</strong>
              <span>Valid records</span>
            </div>

            <div>
              <strong>{importResult.invalidRows.length}</strong>
              <span>Invalid records</span>
            </div>
          </div>

          {importResult.validRows.length > 0 && (
            <div className="csv-preview-section">
              <h4>
                <CheckCircle2 size={16} />
                Ready to import
              </h4>

              <div className="csv-preview-table-wrapper">
                <table className="csv-preview-table">
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Course</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {importResult.validRows.slice(0, 10).map((row) => {
                      const lecture = row.lecture;
                      if (!lecture) return null;

                      return (
                        <tr key={row.rowNumber}>
                          <td>{row.rowNumber}</td>
                          <td>{getCourseName(lecture.courseId)}</td>
                          <td>{lecture.date}</td>
                          <td>
                            {lecture.startTime} – {lecture.endTime}
                          </td>
                          <td>{lecture.status}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {importResult.validRows.length > 10 && (
                <p className="csv-preview-note">
                  Showing 10 of {importResult.validRows.length} valid records.
                </p>
              )}
            </div>
          )}

          {importResult.invalidRows.length > 0 && (
            <div className="csv-preview-section csv-invalid-section">
              <h4>
                <AlertCircle size={16} />
                Invalid records
              </h4>

              <div className="csv-invalid-list">
                {importResult.invalidRows.slice(0, 10).map((row, index) => (
                  <div key={`${row.rowNumber}-${index}`}>
                    <strong>Row {row.rowNumber}:</strong> {row.error}
                  </div>
                ))}
              </div>

              {importResult.invalidRows.length > 10 && (
                <p className="csv-preview-note">
                  Showing 10 of {importResult.invalidRows.length} invalid records.
                </p>
              )}
            </div>
          )}

          <div className="csv-import-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={closeImportPreview}
            >
              Cancel
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={importValidLectures}
              disabled={importResult.validRows.length === 0}
            >
              <Upload size={17} />
              Import {importResult.validRows.length} Lectures
            </button>
          </div>
        </div>
      )}

      {courses.length === 0 ? (
        <div className="empty-state">
          <BookOpen size={36} />
          <h3>No courses available</h3>
          <p>Create a course before recording lectures.</p>
        </div>
      ) : (
        <>
          <div className="lecture-filters">
            <div className="lecture-search">
              <Search size={18} />

              <input
                type="text"
                placeholder="Search courses, topics or notes..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>

            <div className="lecture-filter-controls">
              <div className="lecture-filter-item">
                <label htmlFor="filter-course">Course</label>

                <select
                  id="filter-course"
                  value={selectedCourse}
                  onChange={(event) => setSelectedCourse(event.target.value)}
                >
                  <option value="ALL">All Courses</option>

                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lecture-filter-item">
                <label htmlFor="filter-status">Status</label>

                <select
                  id="filter-status"
                  value={selectedStatus}
                  onChange={(event) => setSelectedStatus(event.target.value)}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <div className="lecture-filter-item">
                <label htmlFor="filter-sort">Sort By</label>

                <select
                  id="filter-sort"
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value)}
                >
                  <option value="NEWEST">Newest First</option>
                  <option value="OLDEST">Oldest First</option>
                </select>
              </div>
            </div>

            <div className="lecture-filter-controls lecture-date-filters">
              <div className="lecture-filter-item">
                <label htmlFor="filter-start-date">From Date</label>

                <input
                  id="filter-start-date"
                  type="date"
                  value={startDateFilter}
                  max={endDateFilter || undefined}
                  onChange={(event) => setStartDateFilter(event.target.value)}
                />
              </div>

              <div className="lecture-filter-item">
                <label htmlFor="filter-end-date">To Date</label>

                <input
                  id="filter-end-date"
                  type="date"
                  value={endDateFilter}
                  min={startDateFilter || undefined}
                  onChange={(event) => setEndDateFilter(event.target.value)}
                />
              </div>
            </div>

            {invalidDateRange && (
              <p className="csv-import-error">
                <AlertCircle size={17} />
                The start date cannot be later than the end date.
              </p>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                className="secondary-button lecture-clear-filters"
                onClick={clearFilters}
              >
                <X size={15} />
                Clear Filters
              </button>
            )}
          </div>

          <div className="lecture-results-info">
            <span>
              <SlidersHorizontal size={15} />
              Showing {sortedLectures.length} of {lectures.length} lectures
            </span>
          </div>

          {/* Lecture Statistics */}
          <div className="lecture-stats-section">
            <div className="lecture-stats-heading">
              <h3>
                <BarChart3 size={19} />
                Lecture Statistics
              </h3>
              <span>Based on current filters</span>
            </div>

            <div className="lecture-stats-grid">
              <div className="lecture-stat-card total">
                <div className="lecture-stat-icon">
                  <BookOpen size={20} />
                </div>
                <div>
                  <span>Total Lectures</span>
                  <strong>{lectureStats.total}</strong>
                </div>
              </div>

              <div className="lecture-stat-card present">
                <div className="lecture-stat-icon">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <span>Present</span>
                  <strong>{lectureStats.present}</strong>
                </div>
              </div>

              <div className="lecture-stat-card absent">
                <div className="lecture-stat-icon">
                  <XCircle size={20} />
                </div>
                <div>
                  <span>Absent</span>
                  <strong>{lectureStats.absent}</strong>
                </div>
              </div>

              <div className="lecture-stat-card cancelled">
                <div className="lecture-stat-icon">
                  <Ban size={20} />
                </div>
                <div>
                  <span>Cancelled</span>
                  <strong>{lectureStats.cancelled}</strong>
                </div>
              </div>
            </div>
          </div>

          {sortedLectures.length === 0 ? (
            <div className="empty-state">
              <Search size={36} />
              <h3>No matching lectures</h3>
              <p>Try changing your search or filters.</p>

              <button
                className="secondary-button"
                onClick={clearFilters}
                type="button"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="lecture-list">
              {sortedLectures.map((lecture) => (
                <article className="lecture-card" key={lecture.id}>
                  <div className="lecture-date">
                    <CalendarDays size={19} />
                    <span>{lecture.date}</span>
                  </div>

                  <div className="lecture-details">
                    <h3>{getCourseName(lecture.courseId)}</h3>

                    <p>
                      <Clock size={14} />
                      {lecture.startTime} – {lecture.endTime}
                    </p>

                    {lecture.topic && <p>{lecture.topic}</p>}

                    {lecture.notes && (
                      <p className="lecture-notes">{lecture.notes}</p>
                    )}
                  </div>

                  <div
                    className={`lecture-status ${lecture.status.toLowerCase()}`}
                  >
                    {getStatusIcon(lecture.status)}
                    <span>{lecture.status}</span>
                  </div>

                  <button
                    className="lecture-delete-button"
                    onClick={() => openEditModal(lecture)}
                    aria-label="Edit lecture"
                    title="Edit lecture"
                    type="button"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    className="lecture-delete-button"
                    onClick={() => {
                      if (
                        window.confirm(
                          "Are you sure you want to delete this lecture?"
                        )
                      ) {
                        deleteLecture(lecture.id);
                      }
                    }}
                    aria-label="Delete lecture"
                    title="Delete lecture"
                    type="button"
                  >
                    <Trash2 size={17} />
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="modal-content lecture-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>{editingLectureId ? "Edit Lecture" : "Add Lecture"}</h2>
                <p>
                  {editingLectureId
                    ? "Update the details of your lecture."
                    : "Enter the details of your lecture."}
                </p>
              </div>

              <button
                className="modal-close"
                onClick={closeModal}
                aria-label="Close modal"
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="lecture-course">Course *</label>

                <select
                  id="lecture-course"
                  value={courseId}
                  onChange={(event) => setCourseId(event.target.value)}
                  required
                >
                  <option value="">Select a course</option>

                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {course.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="lecture-date">Date *</label>

                <input
                  id="lecture-date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="lecture-start">Start Time *</label>

                  <input
                    id="lecture-start"
                    type="time"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="lecture-end">End Time *</label>

                  <input
                    id="lecture-end"
                    type="time"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Attendance Status *</label>

                <div className="status-options">
                  {(["PRESENT", "ABSENT", "CANCELLED"] as const).map(
                    (value) => (
                      <button
                        key={value}
                        type="button"
                        className={`status-option ${
                          status === value ? "selected" : ""
                        } ${value.toLowerCase()}`}
                        onClick={() => setStatus(value)}
                      >
                        {getStatusIcon(value)}
                        {value}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="lecture-topic">Topic (optional)</label>

                <input
                  id="lecture-topic"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="e.g. Introduction to Trees"
                />
              </div>

              <div className="form-group">
                <label htmlFor="lecture-notes">Notes (optional)</label>

                <textarea
                  id="lecture-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Add any notes about this lecture..."
                  rows={3}
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  {editingLectureId ? "Update Lecture" : "Save Lecture"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
