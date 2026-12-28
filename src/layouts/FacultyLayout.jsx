import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  UserRound,
  LogOut,
  GraduationCap,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

export default function FacultyLayout() {
  const { profile, logout, hasSubmittedSelection, submissionCheckLoading } =
    useAuth();

  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const menuItems = [
    { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard },

    // Show Subject Selection only before submission
    ...(!hasSubmittedSelection && !submissionCheckLoading
      ? [
          {
            title: "Subject Selection",
            path: "/subject-selection",
            icon: BookOpen,
          },
        ]
      : []),

    { title: "My Selections", path: "/my-selections", icon: ClipboardList },
    { title: "My Profile", path: "/profile", icon: UserRound },
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="faculty-layout">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`faculty-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <GraduationCap size={30} />
          <div>
            <h2>Faculty Portal</h2>
            <span>Academic Management</span>
          </div>
          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-menu-heading">MAIN MENU</div>

        <nav className="sidebar-navigation">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={19} />
                <span>{item.title}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {profile?.full_name?.charAt(0)?.toUpperCase() || "F"}
            </div>
            <div className="sidebar-user-info">
              <strong>{profile?.full_name || "Faculty"}</strong>
              <span>{profile?.designation || "Faculty Member"}</span>
            </div>
          </div>

          <button className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="faculty-main">
        <header className="faculty-topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={23} />
          </button>

          <div className="topbar-title">Faculty Dashboard</div>

          <div className="topbar-profile">
            <div className="topbar-avatar">
              {profile?.full_name?.charAt(0)?.toUpperCase() || "F"}
            </div>
            <span>{profile?.full_name || "Faculty"}</span>
          </div>
        </header>

        <div className="faculty-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
