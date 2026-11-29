import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarCheck,
  CalendarDays,
  Wallet,
  FileText,
  ChartNoAxesCombined,
  Settings,
  LogOut
} from "lucide-react";
import "./MainLayout.css";

const links = [
  ["/", "Dashboard", LayoutDashboard],
  ["/employees", "Employees", Users],
  ["/departments", "Departments", Building2],
  ["/attendance", "Attendance", CalendarCheck],
  ["/leaves", "Leave Management", CalendarDays],
  ["/payroll", "Payroll", Wallet],
  ["/payslips", "Payslips", FileText],
  ["/reports", "Reports", ChartNoAxesCombined],
  ["/settings", "Settings", Settings]
];

export default function MainLayout() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("payflow_user") || "{}");

  const fullName = user.full_name || "User";
  const firstName = fullName.split(" ")[0];
  const initial = firstName.charAt(0).toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem("payflow_token");
    localStorage.removeItem("payflow_user");
    navigate("/login", { replace: true });
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">P</span>
          <span>PayFlow</span>
        </div>

        <p className="nav-caption">WORKSPACE</p>

        <nav className="sidebar-nav">
          {links.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          HR & Payroll Management
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <span className="eyebrow">PAYFLOW WORKSPACE</span>
            <strong>People Operations</strong>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">{initial}</div>

            <span className="user-name">{firstName}</span>

            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
            >
              <LogOut size={19} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <section className="page-content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}