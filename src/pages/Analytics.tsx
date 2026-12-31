
import { useState } from "react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";

import {
  BookOpen,
  CheckCircle2,
  XCircle,
  Target,
  TrendingUp,
  CalendarDays,
} from "lucide-react";

import { format, subMonths } from "date-fns";

import { useApp } from "../context/AppContext";
import { calculateAttendance } from "../utils/attendance";

const COLORS = {
  present: "#4cceac",
  absent: "#ee6c79",
  accent: "#8275f5",
};

export default function Analytics() {
  const { courses, lectures, semesters } = useApp();

  const [selectedSemesterId, setSelectedSemesterId] = useState("all");

  // Filter courses based on selected semester
  const filteredCourses =
    selectedSemesterId === "all"
      ? courses
      : courses.filter(
          (course) => course.semesterId === selectedSemesterId
        );

  // Get IDs of courses belonging to the selected semester
  const filteredCourseIds = new Set(
    filteredCourses.map((course) => course.id)
  );

  // Filter lectures belonging to selected courses
  const filteredLectures =
    selectedSemesterId === "all"
      ? lectures
      : lectures.filter((lecture) =>
          filteredCourseIds.has(lecture.courseId)
        );

  // Overall attendance
  const overall = calculateAttendance(filteredLectures);

  // Present vs absent chart data
  const distributionData = [
    {
      name: "Present",
      value: overall.attendedLectures,
      color: COLORS.present,
    },
    {
      name: "Absent",
      value: overall.missedLectures,
      color: COLORS.absent,
    },
  ].filter((item) => item.value > 0);

  // Course-wise attendance
  const courseData = filteredCourses.map((course) => {
    const courseLectures = filteredLectures.filter(
      (lecture) => lecture.courseId === course.id
    );

    const summary = calculateAttendance(courseLectures);

    return {
      name: course.code || course.name,
      attendance: summary.attendancePercentage,
      target: course.targetAttendance,
      total: summary.totalLectures,
      attended: summary.attendedLectures,
      missed: summary.missedLectures,
    };
  });

  // Monthly attendance trend (last 6 months)
  const monthlyData = Array.from({ length: 6 }, (_, index) => {
    const monthDate = subMonths(new Date(), 5 - index);
    const monthKey = format(monthDate, "yyyy-MM");

    const monthLectures = filteredLectures.filter(
      (lecture) =>
        lecture.date.slice(0, 7) === monthKey &&
        lecture.status !== "CANCELLED"
    );

    const attended = monthLectures.filter(
      (lecture) => lecture.status === "PRESENT"
    ).length;

    const missed = monthLectures.filter(
      (lecture) => lecture.status === "ABSENT"
    ).length;

    const total = attended + missed;

    return {
      month: format(monthDate, "MMM"),
      attendance:
        total > 0
          ? Number(((attended / total) * 100).toFixed(1))
          : null,
      present: attended,
      absent: missed,
    };
  });

  // Courses below their individual targets
  const coursesBelowTarget = courseData.filter(
    (course) =>
      course.total > 0 && course.attendance < course.target
  );

  const targetMetCourses = courseData.filter(
    (course) =>
      course.total > 0 && course.attendance >= course.target
  ).length;

  return (
    <section className="analytics-page">
      {/* Page heading */}
      <div className="courses-heading">
        <div>
          <p className="welcome-label">PERFORMANCE INSIGHTS</p>
          <h2>Attendance Analytics</h2>
          <p>Understand your attendance and academic performance.</p>
        </div>
      </div>

      {/* Semester filter */}
      <div className="analytics-filter">
        <label htmlFor="analytics-semester">
          <CalendarDays size={17} />
          Filter by semester
        </label>

        <select
          id="analytics-semester"
          value={selectedSemesterId}
          onChange={(event) =>
            setSelectedSemesterId(event.target.value)
          }
        >
          <option value="all">All Semesters</option>

          {semesters.map((semester) => (
            <option key={semester.id} value={semester.id}>
              {semester.name}
            </option>
          ))}
        </select>
      </div>

      {/* Summary cards */}
      <div className="analytics-summary-grid">
        <div className="analytics-summary-card">
          <div className="analytics-summary-icon purple">
            <Target size={21} />
          </div>
          <div>
            <p>Overall Attendance</p>
            <h3>{overall.attendancePercentage.toFixed(1)}%</h3>
          </div>
        </div>

        <div className="analytics-summary-card">
          <div className="analytics-summary-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <p>Classes Attended</p>
            <h3>{overall.attendedLectures}</h3>
          </div>
        </div>

        <div className="analytics-summary-card">
          <div className="analytics-summary-icon red">
            <XCircle size={21} />
          </div>
          <div>
            <p>Classes Missed</p>
            <h3>{overall.missedLectures}</h3>
          </div>
        </div>

        <div className="analytics-summary-card">
          <div className="analytics-summary-icon purple">
            <BookOpen size={21} />
          </div>
          <div>
            <p>Total Lectures</p>
            <h3>{overall.totalLectures}</h3>
          </div>
        </div>
      </div>

      {/* Main charts */}
      <div className="analytics-charts-grid">
        {/* Attendance distribution */}
        <div className="analytics-card">
          <div className="analytics-card-heading">
            <div>
              <h3>Attendance Distribution</h3>
              <p>Present and absent lecture breakdown</p>
            </div>
          </div>

          {distributionData.length > 0 ? (
            <>
              <div className="analytics-pie-container">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={distributionData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={4}
                    >
                      {distributionData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.color}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      contentStyle={{
                        background: "#171923",
                        border: "1px solid #272936",
                        borderRadius: "8px",
                        color: "#f1f2f9",
                      }}
                    />

                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="analytics-distribution-details">
                <div>
                  <span className="distribution-dot present-dot" />
                  Present
                  <strong>{overall.attendedLectures}</strong>
                </div>

                <div>
                  <span className="distribution-dot absent-dot" />
                  Absent
                  <strong>{overall.missedLectures}</strong>
                </div>
              </div>
            </>
          ) : (
            <p className="analytics-empty">
              No attendance records available yet.
            </p>
          )}
        </div>

        {/* Monthly trend */}
        <div className="analytics-card">
          <div className="analytics-card-heading">
            <div>
              <h3>Monthly Attendance Trend</h3>
              <p>Your attendance percentage over the last 6 months</p>
            </div>

            <TrendingUp size={20} color={COLORS.accent} />
          </div>

          {monthlyData.some(
            (month) => month.present + month.absent > 0
          ) ? (
            <ResponsiveContainer width="100%" height={270}>
              <LineChart
                data={monthlyData}
                margin={{ top: 15, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#272936"
                />

                <XAxis
                  dataKey="month"
                  stroke="#9295a7"
                  tickLine={false}
                />

                <YAxis
                  domain={[0, 100]}
                  stroke="#9295a7"
                  tickLine={false}
                  tickFormatter={(value) => `${value}%`}
                />

                <Tooltip
                  formatter={(value) =>
                    value == null
                      ? ["No records", "Attendance"]
                      : [`${value}%`, "Attendance"]
                  }
                  contentStyle={{
                    background: "#171923",
                    border: "1px solid #272936",
                    borderRadius: "8px",
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="attendance"
                  stroke={COLORS.accent}
                  strokeWidth={3}
                  dot={{ r: 4, fill: COLORS.accent }}
                  activeDot={{ r: 6 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="analytics-empty">
              Record lectures to see your monthly attendance trend.
            </p>
          )}
        </div>
      </div>

      {/* Course comparison */}
      <div className="analytics-card analytics-course-card">
        <div className="analytics-card-heading">
          <div>
            <h3>Course-wise Attendance</h3>
            <p>Compare your attendance across different courses.</p>
          </div>
        </div>

        {courseData.length > 0 ? (
          <ResponsiveContainer width="100%" height={320}>
            <BarChart
              data={courseData}
              margin={{ top: 15, right: 15, left: -15, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#272936"
                vertical={false}
              />

              <XAxis
                dataKey="name"
                stroke="#9295a7"
                tickLine={false}
              />

              <YAxis
                domain={[0, 100]}
                stroke="#9295a7"
                tickLine={false}
                tickFormatter={(value) => `${value}%`}
              />

              <Tooltip
                formatter={(value, name) => [
                  `${value}%`,
                  name === "attendance" ? "Attendance" : "Target",
                ]}
                contentStyle={{
                  background: "#171923",
                  border: "1px solid #272936",
                  borderRadius: "8px",
                }}
              />

              <Legend />

              <Bar
                dataKey="attendance"
                name="Attendance"
                fill={COLORS.accent}
                radius={[5, 5, 0, 0]}
              />

              <Bar
                dataKey="target"
                name="Target"
                fill={COLORS.present}
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="analytics-empty">
            Add courses to see course-wise analytics.
          </p>
        )}
      </div>

      {/* Target insights */}
      <div className="analytics-card analytics-insights-card">
        <div className="analytics-card-heading">
          <div>
            <h3>Attendance Insights</h3>
            <p>Understand how your courses are performing.</p>
          </div>
        </div>

        <div className="analytics-insights-grid">
          <div className="analytics-insight-item">
            <span className="insight-label">Target achieved</span>
            <strong className="insight-success">
              {targetMetCourses}
            </strong>
            <p>Courses meeting their attendance target</p>
          </div>

          <div className="analytics-insight-item">
            <span className="insight-label">Below target</span>
            <strong className="insight-danger">
              {coursesBelowTarget.length}
            </strong>
            <p>Courses needing attendance improvement</p>
          </div>
        </div>

        {coursesBelowTarget.length > 0 && (
          <div className="analytics-warning-list">
            <h4>Courses needing attention</h4>

            {coursesBelowTarget.map((course) => (
              <div
                className="analytics-warning-item"
                key={course.name}
              >
                <span>{course.name}</span>

                <strong>
                  {course.attendance.toFixed(1)}%
                  <small> / {course.target}% target</small>
                </strong>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
