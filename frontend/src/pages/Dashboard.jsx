
import { useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  CalendarDays,
  Wallet
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import StatCard from "../components/StatCard";

const payrollData = [
  { month: "Jan", amount: 0 },
  { month: "Feb", amount: 0 },
  { month: "Mar", amount: 0 },
  { month: "Apr", amount: 0 },
  { month: "May", amount: 0 },
  { month: "Jun", amount: 0 }
];

export default function Dashboard() {
  const [dashboard, setDashboard] = useState({
    total_employees: 0,
    active_employees: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await fetch(
          "http://127.0.0.1:8000/api/dashboard/summary"
        );

        if (!response.ok) {
          throw new Error("Unable to load dashboard data");
        }

        const data = await response.json();

        setDashboard({
          total_employees: data.total_employees ?? 0,
          active_employees: data.active_employees ?? 0
        });

        setError("");
      } catch (err) {
        console.error("Dashboard API error:", err);
        setError("Unable to connect to the backend API.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">OVERVIEW</span>
          <h1>Dashboard</h1>
          <p>
            Here is a snapshot of your workforce and payroll activity.
          </p>
        </div>

        <span className="date-chip">Company overview</span>
      </div>

      {error && <p className="error-message">{error}</p>}

      <div className="stats-grid">
        <StatCard
          label="Total employees"
          value={loading ? "..." : dashboard.total_employees}
          note={`${dashboard.active_employees} active employees`}
          icon={Users}
        />

        <StatCard
          label="Present today"
          value="0"
          note="Attendance summary"
          icon={UserCheck}
        />

        <StatCard
          label="On leave"
          value="0"
          note="Leave summary"
          icon={CalendarDays}
        />

        <StatCard
          label="Monthly payroll"
          value="₹0"
          note="Payroll summary"
          icon={Wallet}
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Payroll overview</h2>
              <p>Monthly payroll totals</p>
            </div>

            <span className="pill">Last 6 months</span>
          </div>

          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={payrollData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  formatter={(value) =>
                    `₹${Number(value).toLocaleString("en-IN")}`
                  }
                />

                <Bar
                  dataKey="amount"
                  fill="#5576E8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Quick summary</h2>
              <p>Current operational indicators</p>
            </div>
          </div>

          <div className="summary-row">
            <span>Active employees</span>
            <strong>{dashboard.active_employees}</strong>
          </div>

          <div className="summary-row">
            <span>Total employees</span>
            <strong>{dashboard.total_employees}</strong>
          </div>

          <div className="summary-row">
            <span>Pending leave requests</span>
            <strong>0</strong>
          </div>

          <div className="summary-row">
            <span>Payroll status</span>
            <strong className="text-green">Not processed</strong>
          </div>
        </section>
      </div>

      <section className="panel note-panel">
        <h2>Welcome to PayFlow</h2>
        <p>
          Your HR and Payroll workspace is ready.
          Manage employees, departments, attendance and payroll
          records from one place.
        </p>
      </section>
    </>
  );
}
