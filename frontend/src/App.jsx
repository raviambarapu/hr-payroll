
import { Navigate, Route, Routes } from "react-router-dom";

import MainLayout from "./layout/MainLayout";
import Timesheet from "./pages/timesheet/Timesheet";
import Documents from "./pages/documents/Documents";

// Dashboard and HR modules
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/employees/Employees";
import Departments from "./pages/departments/Departments";
import Attendance from "./pages/attendance/Attendance";
import Leaves from "./pages/leaves/Leaves";

// Payroll modules
import Payroll from "./pages/payroll/Payroll";
import Payslips from "./pages/payslips/Payslips";

// Other modules
import Reports from "./pages/reports/Reports";
import Settings from "./pages/settings/Settings";
import Recruitment from "./pages/recruitment/Recruitment";
import Notification from "./pages/notifications/Notifications";
import Performance from "./pages/performance/Performance";
import AssetInventory from "./pages/assets-inventory/AssetInventory";

// Authentication
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <Routes>

      {/* PUBLIC ROUTES */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* PROTECTED ROUTES */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>

          {/* Dashboard */}
          <Route path="/" element={<Dashboard />} />

          {/* Employee Management */}
          <Route path="/employees" element={<Employees />} />
          <Route path="/departments" element={<Departments />} />
          <Route path="/recruitment" element={<Recruitment />} />
          <Route path="/performance" element={<Performance />} />

          {/* Attendance, Timesheet and Leave */}
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/timesheet" element={<Timesheet />} />
          <Route path="/leaves" element={<Leaves />} />

          {/* Payroll */}
          <Route path="/payroll" element={<Payroll />} />
          <Route path="/payslips" element={<Payslips />} />

          {/* Documents */}
          <Route path="/documents" element={<Documents />} />

          {/* Asset and Inventory */}
          <Route
            path="/assets-inventory"
            element={<AssetInventory />}
          />

          {/* Reports and Settings */}
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />

          {/* Notifications */}
          <Route
            path="/notifications"
            element={<Notification />}
          />

        </Route>
      </Route>

      {/* INVALID ROUTES */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}
