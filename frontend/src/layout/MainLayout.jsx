import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard, Users, Building2, CalendarCheck, CalendarDays,
  Wallet, FileText, ChartNoAxesCombined, Settings
} from "lucide-react";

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
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">P</span><span>PayFlow</span></div>
        <p className="nav-caption">WORKSPACE</p>
        <nav>
          {links.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === "/"}>
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">HR & Payroll Management</div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div><span className="eyebrow">PAYFLOW WORKSPACE</span><strong>People Operations</strong></div>
          <div className="topbar-right"><span className="status-dot" /> Local workspace</div>
        </header>
        <section className="page-content"><Outlet /></section>
      </main>
    </div>
  );
}
