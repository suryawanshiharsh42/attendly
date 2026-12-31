
import { useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Ban,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export default function Calendar() {
  const { lectures, courses } = useApp();

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd,
  });

  const selectedLectures = lectures
    .filter((lecture) =>
      isSameDay(parseISO(lecture.date), selectedDate)
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const selectedPresent = selectedLectures.filter(
    (lecture) => lecture.status === "PRESENT"
  ).length;

  const selectedAbsent = selectedLectures.filter(
    (lecture) => lecture.status === "ABSENT"
  ).length;

  const selectedCancelled = selectedLectures.filter(
    (lecture) => lecture.status === "CANCELLED"
  ).length;

  function getLecturesForDay(date: Date) {
    return lectures.filter((lecture) =>
      isSameDay(parseISO(lecture.date), date)
    );
  }

  function getDayStatus(date: Date) {
    const dayLectures = getLecturesForDay(date);

    const present = dayLectures.filter(
      (lecture) => lecture.status === "PRESENT"
    ).length;

    const absent = dayLectures.filter(
      (lecture) => lecture.status === "ABSENT"
    ).length;

    const cancelled = dayLectures.filter(
      (lecture) => lecture.status === "CANCELLED"
    ).length;

    if (present + absent === 0) {
      return cancelled > 0 ? "cancelled-only" : "no-data";
    }

    if (present > 0 && absent === 0) return "all-present";
    if (absent > 0 && present === 0) return "all-absent";

    return "mixed";
  }

  function getCourseName(courseId: string) {
    return (
      courses.find((course) => course.id === courseId)?.name ??
      "Unknown course"
    );
  }

  const monthLectures = lectures.filter((lecture) =>
    isSameMonth(parseISO(lecture.date), currentMonth)
  );

  const monthPresent = monthLectures.filter(
    (lecture) => lecture.status === "PRESENT"
  ).length;

  const monthAbsent = monthLectures.filter(
    (lecture) => lecture.status === "ABSENT"
  ).length;

  const monthCounted = monthPresent + monthAbsent;

  const monthPercentage =
    monthCounted > 0 ? (monthPresent / monthCounted) * 100 : 0;

  return (
    <section className="calendar-page">
      <div className="calendar-heading">
        <div>
          <p className="welcome-label">YOUR SCHEDULE</p>
          <h2>Academic Calendar</h2>
          <p>View your lectures and attendance by date.</p>
        </div>
      </div>

      {/* Monthly attendance summary */}
      <div className="calendar-month-summary">
        <div className="calendar-summary-card">
          <span>Monthly attendance</span>
          <strong>{monthCounted > 0 ? `${monthPercentage.toFixed(1)}%` : "--"}</strong>
          <p>Present out of completed lectures</p>
        </div>

        <div className="calendar-summary-card">
          <span>Total lectures</span>
          <strong>{monthLectures.length}</strong>
          <p>Recorded this month</p>
        </div>

        <div className="calendar-summary-card">
          <span>Present</span>
          <strong className="calendar-summary-present">{monthPresent}</strong>
          <p>Lectures attended</p>
        </div>

        <div className="calendar-summary-card">
          <span>Absent</span>
          <strong className="calendar-summary-absent">{monthAbsent}</strong>
          <p>Lectures missed</p>
        </div>
      </div>

      <div className="calendar-layout">
        <div className="calendar-card">
          <div className="calendar-toolbar">
            <h3>{format(currentMonth, "MMMM yyyy")}</h3>

            <div className="calendar-navigation">
              <button
                className="calendar-nav-button"
                onClick={() =>
                  setCurrentMonth(subMonths(currentMonth, 1))
                }
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                className="calendar-today-button"
                onClick={() => {
                  setCurrentMonth(new Date());
                  setSelectedDate(new Date());
                }}
              >
                Today
              </button>

              <button
                className="calendar-nav-button"
                onClick={() =>
                  setCurrentMonth(addMonths(currentMonth, 1))
                }
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="calendar-grid">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
              (day) => (
                <div className="calendar-weekday" key={day}>
                  {day}
                </div>
              )
            )}

            {days.map((day) => {
              const dayLectures = getLecturesForDay(day);
              const dayStatus = getDayStatus(day);
              const isSelected = isSameDay(day, selectedDate);

              return (
                <button
                  key={day.toISOString()}
                  className={[
                    "calendar-day",
                    !isSameMonth(day, currentMonth)
                      ? "outside-month"
                      : "",
                    isToday(day) ? "today" : "",
                    isSelected ? "selected" : "",
                    dayLectures.length > 0
                      ? `attendance-day-${dayStatus}`
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => setSelectedDate(day)}
                  aria-label={`${format(day, "d MMMM yyyy")}, ${dayLectures.length} lectures, ${dayStatus}`}
                >
                  <span className="calendar-day-number">
                    {format(day, "d")}
                  </span>

                  {dayLectures.length > 0 && (
                    <span className="calendar-day-indicator">
                      {dayLectures.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="calendar-legend calendar-attendance-legend">
            <span>
              <span className="legend-dot attendance-present-dot" />
              All present
            </span>
            <span>
              <span className="legend-dot attendance-absent-dot" />
              All absent
            </span>
            <span>
              <span className="legend-dot attendance-mixed-dot" />
              Mixed
            </span>
            <span>
              <span className="legend-dot attendance-cancelled-dot" />
              Cancelled only
            </span>
          </div>
        </div>

        <div className="calendar-details-card">
          <div className="calendar-details-heading">
            <div>
              <p className="welcome-label">SELECTED DATE</p>
              <h3>{format(selectedDate, "EEEE, d MMMM")}</h3>
            </div>
            <CalendarDays size={22} />
          </div>

          {selectedLectures.length === 0 ? (
            <div className="calendar-empty">
              <CalendarDays size={32} />
              <h4>No lectures recorded</h4>
              <p>There are no lecture records for this date.</p>
            </div>
          ) : (
            <>
              <div className="calendar-selected-summary">
                <div>
                  <CheckCircle2 size={16} />
                  <span>{selectedPresent} Present</span>
                </div>
                <div>
                  <XCircle size={16} />
                  <span>{selectedAbsent} Absent</span>
                </div>
                <div>
                  <Ban size={16} />
                  <span>{selectedCancelled} Cancelled</span>
                </div>
              </div>

              <div className="calendar-lecture-list">
                {selectedLectures.map((lecture) => (
                  <div className="calendar-lecture-item" key={lecture.id}>
                    <div className="calendar-lecture-time">
                      {lecture.startTime}
                      <span>{lecture.endTime}</span>
                    </div>

                    <div className="calendar-lecture-info">
                      <h4>{getCourseName(lecture.courseId)}</h4>
                      {lecture.topic && <p>{lecture.topic}</p>}
                      <span
                        className={`lecture-status ${lecture.status.toLowerCase()}`}
                      >
                        {lecture.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
