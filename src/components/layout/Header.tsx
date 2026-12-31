
import type { PageName } from "./Sidebar";
import NotificationCenter from "./NotificationCenter";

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

export default function Header({ activePage }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-left">
        <div className="header-title">
          <h1>{pageTitles[activePage]}</h1>
          <p>Manage your academic attendance</p>
        </div>
      </div>

      <div className="header-right">
        <NotificationCenter />
      </div>
    </header>
  );
}
