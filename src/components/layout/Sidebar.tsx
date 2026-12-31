
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Settings,
  GraduationCap,
  ChevronLeft,
  ChartNoAxesCombined,
} from "lucide-react";

export type PageName =
  | "dashboard"
  | "courses"
  | "semesters"
  | "lectures"
  | "calendar"
  | "analytics"
  | "settings";

interface SidebarProps {
  activePage: PageName;
  onNavigate: (page: PageName) => void;
}

const navigation = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    page: "dashboard" as PageName,
  },
  {
    label: "My Courses",
    icon: BookOpen,
    page: "courses" as PageName,
  },
  {
    label: "Semesters",
    icon: CalendarRange,
    page: "semesters" as PageName,
  },
  {
    label: "Lectures",
    icon: ClipboardList,
    page: "lectures" as PageName,
  },
  {
    label: "Calendar",
    icon: CalendarDays,
    page: "calendar" as PageName,
  },
  {
    label: "Analytics",
    icon: ChartNoAxesCombined,
    page: "analytics" as PageName,
  },
  {
    label: "Settings",
    icon: Settings,
    page: "settings" as PageName,
  },
];

export default function Sidebar({
  activePage,
  onNavigate,
}: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <GraduationCap size={23} />
        </div>

        <span>Attendly</span>

        <button className="sidebar-collapse" aria-label="Collapse sidebar">
          <ChevronLeft size={18} />
        </button>
      </div>

      <div className="sidebar-section-label">MENU</div>

      <nav className="sidebar-navigation" aria-label="Main navigation">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.page;

          return (
            <button
              key={item.page}
              className={`nav-item ${isActive ? "active" : ""}`}
              onClick={() => onNavigate(item.page)}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={1.9} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-footer-icon">
          <GraduationCap size={20} />
        </div>

        <div>
          <p className="sidebar-footer-title">Stay on track!</p>
          <p className="sidebar-footer-text">
            Small steps, better attendance.
          </p>
        </div>
      </div>
    </aside>
  );
}
