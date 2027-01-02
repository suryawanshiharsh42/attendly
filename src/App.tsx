import { AT_RISK_LIMIT } from "./utils/attendanceAlerts";
import MainLayout from "./components/layout/MainLayout";
import { useApp } from "./context/AppContext";
import {
  calculateAttendance,
  calculateAdditionalAbsences,
  calculateLecturesToAttend,
} from "./utils/attendance";
import { calculateAttendanceStreaks } from "./utils/streaks";
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  XCircle,
  TrendingUp,
  TrendingDown,
  Target,
  AlertTriangle,
  ShieldCheck,
  Clock,
  ArrowRight,
  Flame,
  Trophy,
} from "lucide-react";
import "./App.css";

function App() {
  const { courses, lectures, semesters } = useApp();

  const activeSemester = semesters.find((semester) => semester.isActive);

  const dashboardCourses = activeSemester
    ? courses.filter((semesterCourse) => semesterCourse.semesterId === activeSemester.id)
    : courses;

  const courseIds = new Set(dashboardCourses.map((course) => course.id));

  const dashboardLectures = lectures.filter((lecture) =>
    courseIds.has(lecture.courseId)
  );

  const today = new Date().toLocaleDateString("en-CA");

  const streakSummary = calculateAttendanceStreaks(
    dashboardLectures,
    today
  );

  const upcomingLectures = [...dashboardLectures]
    .filter(
      (lecture) =>
        lecture.date >= today && lecture.status !== "CANCELLED"
    )
    .sort((a, b) =>
      `${a.date} ${a.startTime}`.localeCompare(
        `${b.date} ${b.startTime}`
      )
    )
    .slice(0, 5);

  const attendance = calculateAttendance(dashboardLectures);

  const courseAttendance = dashboardCourses.map((course) => {
    const courseLectures = dashboardLectures.filter(
      (lecture) => lecture.courseId === course.id
    );

    const summary = calculateAttendance(courseLectures);
    const hasCourseAttendance = summary.totalLectures > 0;

    const safeBunks = hasCourseAttendance
      ? calculateAdditionalAbsences(
          summary.attendedLectures,
          summary.missedLectures,
          course.targetAttendance
        )
      : 0;

    const lecturesToAttend =
      hasCourseAttendance &&
      summary.attendancePercentage < course.targetAttendance
        ? calculateLecturesToAttend(
            summary.attendedLectures,
            summary.missedLectures,
            course.targetAttendance
          )
        : 0;

    let goalStatus: "no-data" | "below-target" | "at-risk" | "on-track";

    if (!hasCourseAttendance) {
      goalStatus = "no-data";
    } else if (summary.attendancePercentage < course.targetAttendance) {
      goalStatus = "below-target";
    } else if (summary.attendancePercentage <= AT_RISK_LIMIT) {
      goalStatus = "at-risk";
    } else {
      goalStatus = "on-track";
    }

    return {
      ...course,
      attendance: summary,
      hasCourseAttendance,
      safeBunks,
      lecturesToAttend,
      goalStatus,
    };
  });

  const hasAttendance = attendance.totalLectures > 0;

  const countedLectures =
    attendance.attendedLectures + attendance.missedLectures;

  const presentPercentage =
    countedLectures > 0
      ? (attendance.attendedLectures / countedLectures) * 100
      : 0;

  const absentPercentage =
    countedLectures > 0
      ? (attendance.missedLectures / countedLectures) * 100
      : 0;

  const targetMetCourses = courseAttendance.filter(
    (course) =>
      course.hasCourseAttendance &&
      course.attendance.attendancePercentage >= course.targetAttendance
  ).length;

  const belowTargetCourses = courseAttendance.filter(
    (course) => course.goalStatus === "below-target"
  );

  const atRiskCourses = courseAttendance.filter(
    (course) => course.goalStatus === "at-risk"
  );

  const onTrackCourses = courseAttendance.filter(
    (course) => course.goalStatus === "on-track"
  );

  function formatLectureDate(lectureDate: string) {
    const [year, month, day] = lectureDate.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    if (lectureDate === today) return "Today";

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (
      date.getFullYear() === tomorrow.getFullYear() &&
      date.getMonth() === tomorrow.getMonth() &&
      date.getDate() === tomorrow.getDate()
    ) {
      return "Tomorrow";
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function openLectureHistory() {
    window.dispatchEvent(new Event("attendly:open-lecture"));
  }

  function getStreakMessage() {
    if (streakSummary.currentStreak === 0) {
      return "Attend your next lecture to start a new streak.";
    }

    if (streakSummary.currentStreak >= 10) {
      return "Outstanding consistency! Keep the momentum going.";
    }

    if (streakSummary.currentStreak >= 5) {
      return "Great work! You're building a strong habit.";
    }

    return "Nice progress! Keep showing up.";
  }

  return (
    <MainLayout>
      <div className="dashboard">
        <div className="welcome-section">
          <div>
            <p className="welcome-label">YOUR ACADEMIC OVERVIEW</p>
            <h2>Welcome back! 👋</h2>
            <p className="welcome-description">
              Here's what's happening with your attendance.
            </p>
          </div>
        </div>

        {/* Statistics */}
        <div className="dashboard-stats">
          <div className="stat-card">
            <div className="stat-card-top">
              <span className="stat-label">Overall Attendance</span>
              <span className="stat-icon purple">%</span>
            </div>
            <h3>{hasAttendance ? `${attendance.attendancePercentage.toFixed(1)}%` : "--%"}</h3>
            <p className="stat-description">
              {hasAttendance ? "Current attendance" : "No attendance data yet"}
            </p>
          </div>

          <div className="stat-card">
            <div className="stat-card-top">
              <span className="stat-label">Total Lectures</span>
              <span className="stat-icon blue"><CalendarDays size={19} /></span>
            </div>
            <h3>{attendance.totalLectures}</h3>
            <p className="stat-description">Recorded lectures</p>
          </div>

          <div className="stat-card">
            <div className="stat-card-top">
              <span className="stat-label">Classes Attended</span>
              <span className="stat-icon green"><CheckCircle2 size={19} /></span>
            </div>
            <h3>{attendance.attendedLectures}</h3>
            <p className="stat-description">Present lectures</p>
          </div>

          <div className="stat-card">
            <div className="stat-card-top">
              <span className="stat-label">Classes Missed</span>
              <span className="stat-icon red"><XCircle size={19} /></span>
            </div>
            <h3>{attendance.missedLectures}</h3>
            <p className="stat-description">Absent lectures</p>
          </div>
        </div>

        {/* Attendance Streaks */}
        <section className="dashboard-panel streak-panel">
          <div className="panel-heading">
            <div>
              <h3>Attendance Streaks</h3>
              <p>Celebrate your consistency and keep showing up.</p>
            </div>
            <span className="panel-period">
              {streakSummary.currentStreak > 0 ? "In progress" : "Get started"}
            </span>
          </div>

          <div className="streak-cards">
            <div className="streak-card current-streak-card">
              <div className="streak-card-icon">
                <Flame size={23} />
              </div>
              <div>
                <span>Current streak</span>
                <h3>{streakSummary.currentStreak}</h3>
                <p>
                  {streakSummary.currentStreak === 1 ? "lecture" : "lectures"} in a row
                </p>
              </div>
            </div>

            <div className="streak-card longest-streak-card">
              <div className="streak-card-icon">
                <Trophy size={23} />
              </div>
              <div>
                <span>Longest streak</span>
                <h3>{streakSummary.longestStreak}</h3>
                <p>
                  {streakSummary.longestStreak === 1 ? "lecture" : "lectures"} in a row
                </p>
              </div>
            </div>
          </div>

          <div className="streak-message">
            <Flame size={17} />
            <span>{getStreakMessage()}</span>
          </div>

          <div className="recent-attendance">
            <div className="recent-attendance-heading">
              <h4>Recent attendance</h4>
              <span>Last 5 completed lectures</span>
            </div>

            {streakSummary.recentLectures.length > 0 ? (
              <div className="recent-attendance-list">
                {streakSummary.recentLectures.map((lecture) => {
                  const course = courses.find(
                    (item) => item.id === lecture.courseId
                  );

                  return (
                    <div className="recent-attendance-item" key={lecture.id}>
                      <div
                        className="recent-attendance-color"
                        style={{
                          backgroundColor: course?.color ?? "var(--accent)",
                        }}
                      />

                      <div className="recent-attendance-info">
                        <strong>{course?.name ?? "Unknown course"}</strong>
                        <span>
                          {formatLectureDate(lecture.date)} · {lecture.startTime}
                        </span>
                      </div>

                      <span className={`recent-attendance-status ${lecture.status.toLowerCase()}`}>
                        {lecture.status === "PRESENT" ? (
                          <CheckCircle2 size={14} />
                        ) : (
                          <XCircle size={14} />
                        )}
                        {lecture.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state compact">
                <div className="empty-state-icon">
                  <CalendarDays size={22} />
                </div>
                <h4>No completed lectures yet</h4>
                <p>Your recent attendance records will appear here.</p>
              </div>
            )}
          </div>
        </section>

        {/* Upcoming Lectures */}
        <section className="dashboard-panel upcoming-lectures-panel">
          <div className="panel-heading">
            <div>
              <h3>Upcoming Lectures</h3>
              <p>Your next scheduled classes</p>
            </div>
            <button type="button" className="upcoming-view-all" onClick={openLectureHistory}>
              View All <ArrowRight size={16} />
            </button>
          </div>

          {upcomingLectures.length > 0 ? (
            <div className="upcoming-lectures-list">
              {upcomingLectures.map((lecture) => {
                const course = courses.find((item) => item.id === lecture.courseId);

                return (
                  <div className="upcoming-lecture-card" key={lecture.id}>
                    <div
                      className="upcoming-lecture-color"
                      style={{ backgroundColor: course?.color ?? "var(--accent)" }}
                    />
                    <div className="upcoming-lecture-details">
                      <h4>{course?.name ?? "Unknown course"}</h4>
                      <span>{course?.code ?? "Unknown code"}</span>
                      {lecture.topic && <p>{lecture.topic}</p>}
                    </div>
                    <div className="upcoming-lecture-schedule">
                      <span><CalendarDays size={15} />{formatLectureDate(lecture.date)}</span>
                      <span><Clock size={15} />{lecture.startTime} – {lecture.endTime}</span>
                    </div>
                    <span className={`upcoming-lecture-status ${lecture.status.toLowerCase()}`}>
                      {lecture.status === "PRESENT" ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                      {lecture.status}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-state compact">
              <div className="empty-state-icon"><CalendarDays size={22} /></div>
              <h4>No upcoming lectures</h4>
              <p>Future lectures you record will appear here.</p>
            </div>
          )}
        </section>

        {/* Attendance Goals */}
        <section className="dashboard-panel attendance-goals-panel">
          <div className="panel-heading">
            <div>
              <h3>Attendance Goals</h3>
              <p>Track your progress and see what needs attention.</p>
            </div>
            <span className="panel-period">{courseAttendance.length} courses</span>
          </div>

          {courseAttendance.length > 0 ? (
            <>
              <div className="attendance-goals-summary">
                <div className="goal-summary-item goal-summary-danger">
                  <AlertTriangle size={19} />
                  <div><strong>{belowTargetCourses.length}</strong><span>Below target</span></div>
                </div>
                <div className="goal-summary-item goal-summary-warning">
                  <Target size={19} />
                  <div><strong>{atRiskCourses.length}</strong><span>At risk</span></div>
                </div>
                <div className="goal-summary-item goal-summary-success">
                  <ShieldCheck size={19} />
                  <div><strong>{onTrackCourses.length}</strong><span>On track</span></div>
                </div>
              </div>

              <div className="attendance-goals-list">
                {courseAttendance.map((course) => {
                  const percentage = course.attendance.attendancePercentage;

                  return (
                    <div className="attendance-goal-card" key={course.id}>
                      <div className="attendance-goal-top">
                        <div className="attendance-goal-identity">
                          <div className="dashboard-course-color" style={{ backgroundColor: course.color }} />
                          <div><h4>{course.name}</h4><p>{course.code}</p></div>
                        </div>

                        <span className={`attendance-goal-status ${course.goalStatus}`}>
                          {course.goalStatus === "below-target" && <><AlertTriangle size={14} />Below target</>}
                          {course.goalStatus === "at-risk" && <><Target size={14} />At risk</>}
                          {course.goalStatus === "on-track" && <><ShieldCheck size={14} />On track</>}
                          {course.goalStatus === "no-data" && <><CalendarDays size={14} />No data</>}
                        </span>
                      </div>

                      <div className="attendance-goal-progress-info">
                        <span>Current attendance</span>
                        <strong>{course.hasCourseAttendance ? `${percentage.toFixed(1)}%` : "--"}</strong>
                      </div>

                      <div className="course-progress-track">
                        <div
                          className="course-progress-fill"
                          style={{
                            width: `${course.hasCourseAttendance ? Math.min(percentage, 100) : 0}%`,
                            backgroundColor: course.color,
                          }}
                        />
                      </div>

                      <div className="attendance-goal-footer">
                        <span>Target: {course.targetAttendance}%</span>
                        {course.goalStatus === "below-target" && (
                          <span className="goal-action-text below-target">
                            Attend the next {course.lecturesToAttend} {course.lecturesToAttend === 1 ? "lecture" : "lectures"} to recover
                          </span>
                        )}
                        {course.goalStatus === "at-risk" && (
                          <span className="goal-action-text at-risk">
                            {course.safeBunks === 0 ? "Avoid further absences" : `${course.safeBunks} safe ${course.safeBunks === 1 ? "absence" : "absences"} remaining`}
                          </span>
                        )}
                        {course.goalStatus === "on-track" && (
                          <span className="goal-action-text on-track">
                            {course.safeBunks} safe {course.safeBunks === 1 ? "absence" : "absences"} remaining
                          </span>
                        )}
                        {course.goalStatus === "no-data" && (
                          <span className="goal-action-text no-data">Record lectures to track this goal</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="empty-state compact">
              <div className="empty-state-icon"><Target size={22} /></div>
              <h4>No attendance goals yet</h4>
              <p>Add a course to start tracking your attendance goals.</p>
            </div>
          )}
        </section>

        {/* Main dashboard panels */}
        <div className="dashboard-grid dashboard-grid-modern">
          <section className="dashboard-panel attendance-panel-modern">
            <div className="panel-heading">
              <div>
                <h3>Attendance Overview</h3>
                <p>Your overall attendance performance</p>
              </div>
              <span className="panel-period">{activeSemester?.name ?? "All semesters"}</span>
            </div>

            {hasAttendance ? (
              <div className="attendance-modern-content">
                <div className="attendance-ring-section">
                  <div
                    className="attendance-ring"
                    style={{
                      background: `conic-gradient(var(--accent) ${attendance.attendancePercentage * 3.6}deg, var(--bg-secondary) 0deg)`,
                    }}
                  >
                    <div className="attendance-ring-inner">
                      <span className="attendance-ring-value">{attendance.attendancePercentage.toFixed(1)}%</span>
                      <span className="attendance-ring-label">Attendance</span>
                    </div>
                  </div>
                  <div className="attendance-ring-caption">
                    {attendance.attendancePercentage >= 75 ? (
                      <><TrendingUp size={16} /><span>Good attendance</span></>
                    ) : (
                      <><TrendingDown size={16} /><span>Needs improvement</span></>
                    )}
                  </div>
                </div>

                <div className="attendance-breakdown">
                  <div className="attendance-breakdown-header">
                    <h4>Attendance Breakdown</h4>
                    <span>{countedLectures} counted lectures</span>
                  </div>

                  <div className="attendance-breakdown-item">
                    <div className="breakdown-label">
                      <span className="breakdown-dot present-dot" />
                      <span>Present</span>
                      <strong>{attendance.attendedLectures}</strong>
                    </div>
                    <div className="breakdown-track">
                      <div className="breakdown-fill present-fill" style={{ width: `${presentPercentage}%` }} />
                    </div>
                  </div>

                  <div className="attendance-breakdown-item">
                    <div className="breakdown-label">
                      <span className="breakdown-dot absent-dot" />
                      <span>Absent</span>
                      <strong>{attendance.missedLectures}</strong>
                    </div>
                    <div className="breakdown-track">
                      <div className="breakdown-fill absent-fill" style={{ width: `${absentPercentage}%` }} />
                    </div>
                  </div>

                  <div className="attendance-breakdown-item">
                    <div className="breakdown-label">
                      <span className="breakdown-dot cancelled-dot" />
                      <span>Cancelled</span>
                      <strong>{attendance.cancelledLectures}</strong>
                    </div>
                    <p className="breakdown-note">Excluded from attendance calculation</p>
                  </div>

                  <div className="attendance-summary-box">
                    <Target size={19} />
                    <div>
                      <strong>{targetMetCourses} / {courseAttendance.length}</strong>
                      <span>Courses meeting their attendance target</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">◷</div>
                <h4>No attendance records yet</h4>
                <p>Start recording your lectures to see your attendance statistics here.</p>
              </div>
            )}
          </section>

          <section className="dashboard-panel courses-panel-modern">
            <div className="panel-heading">
              <div>
                <h3>Your Courses</h3>
                <p>Attendance by subject</p>
              </div>
              <span className="panel-period">{dashboardCourses.length} courses</span>
            </div>

            {courseAttendance.length > 0 ? (
              <div className="dashboard-course-list-modern">
                {courseAttendance.map((course) => {
                  const hasCourseAttendance = course.attendance.totalLectures > 0;
                  const percentage = course.attendance.attendancePercentage;
                  const targetMet = hasCourseAttendance && percentage >= course.targetAttendance;

                  return (
                    <div className="dashboard-course-card" key={course.id}>
                      <div className="dashboard-course-card-top">
                        <div className="dashboard-course-identity">
                          <div className="dashboard-course-color" style={{ backgroundColor: course.color }} />
                          <div className="dashboard-course-info">
                            <h4>{course.name}</h4>
                            <p>{course.code}</p>
                          </div>
                        </div>
                        <div className={`dashboard-course-percentage ${targetMet ? "target-met" : "target-missed"}`}>
                          {hasCourseAttendance ? `${percentage.toFixed(1)}%` : "--"}
                        </div>
                      </div>

                      <div className="course-progress-track">
                        <div
                          className="course-progress-fill"
                          style={{
                            width: `${hasCourseAttendance ? percentage : 0}%`,
                            backgroundColor: course.color,
                          }}
                        />
                      </div>

                      <div className="dashboard-course-footer">
                        <span>{course.attendance.attendedLectures} attended · {course.attendance.missedLectures} missed</span>
                        <span>Target: {course.targetAttendance}%</span>
                      </div>

                      <div className="dashboard-course-status">
                        {hasCourseAttendance ? (
                          targetMet ? (
                            <><CheckCircle2 size={14} />Meeting target</>
                          ) : (
                            <><TrendingDown size={14} />Below target</>
                          )
                        ) : (
                          <><CalendarDays size={14} />No lectures recorded</>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state compact">
                <div className="empty-state-icon"><BookOpen size={22} /></div>
                <h4>No courses added</h4>
                <p>Add your first course to get started.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </MainLayout>
  );
}

export default App;