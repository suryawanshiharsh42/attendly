import type { PageName } from "./Sidebar";
import NotificationCenter from "./NotificationCenter";
import ThemeToggle from "./ThemeToggle";

interface HeaderProps {
  activePage: PageName;
}

const pageTitles: Record<PageName, string> = {
  dashboard: "Dashboard",
  courses: "My Courses",
  semesters: "Semesters",
  lectures: "Lectures",
  calendar: "Calendar",
  analytics: "Analytics",
  settings: "Settings",
};

const pageDescriptions: Record<PageName, string> = {
  dashboard: "Your attendance at a glance",
  courses: "Subjects, targets and progress",
  semesters: "Organise your academic terms",
  lectures: "Schedule classes and mark attendance",
  calendar: "Your attendance day by day",
  analytics: "Trends and insights across courses",
  settings: "Preferences and your data",
};

export default function Header({ activePage }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-left">
        <div className="header-title">
          <h1>{pageTitles[activePage]}</h1>
          <p>{pageDescriptions[activePage]}</p>
        </div>
      </div>

      <div className="header-right">
        <ThemeToggle />
        <NotificationCenter />
      </div>
    </header>
  );
}