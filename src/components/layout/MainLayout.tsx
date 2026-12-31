
import { useEffect, useState, type ReactNode } from "react";

import Sidebar, { type PageName } from "./Sidebar";
import Header from "./Header";

import Courses from "../../pages/Courses";
import Semesters from "../../pages/Semesters";
import Lectures from "../../pages/Lectures";
import Calendar from "../../pages/Calendar";
import Analytics from "../../pages/Analytics";
import Settings from "../../pages/Settings";

import { useApp } from "../../context/AppContext";
import { useLectureReminders } from "../../hooks/useLectureReminders";
import { useAttendanceGoalAlerts } from "../../hooks/useAttendanceGoalAlerts";

interface MainLayoutProps {
  children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const [activePage, setActivePage] = useState<PageName>("dashboard");
  const [isLectureModalOpen, setIsLectureModalOpen] = useState(false);

  const { lectures, courses } = useApp();

  // Keep lecture reminders active across all pages.
  useLectureReminders({ lectures, courses });

  // Monitor course attendance goals across all pages.
  useAttendanceGoalAlerts({ courses, lectures });

  useEffect(() => {
    function handleOpenLecture() {
      setIsLectureModalOpen(true);
    }

    window.addEventListener("attendly:open-lecture", handleOpenLecture);

    return () => {
      window.removeEventListener("attendly:open-lecture", handleOpenLecture);
    };
  }, []);

  function renderPage() {
    switch (activePage) {
      case "dashboard":
        return children;

      case "courses":
        return <Courses />;

      case "semesters":
        return <Semesters />;

      case "lectures":
        return (
          <Lectures
            isModalOpen={isLectureModalOpen}
            setIsModalOpen={setIsLectureModalOpen}
          />
        );

      case "calendar":
        return <Calendar />;

      case "analytics":
        return <Analytics />;

      case "settings":
        return <Settings />;

      default:
        return children;
    }
  }

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <div className="main-area">
        <Header activePage={activePage} />

        <main className="page-content">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
