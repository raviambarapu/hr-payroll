
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  UserCheck,
  CalendarDays,
  Wallet,
  RefreshCw,
  CircleDollarSign,
  FileText,
  TrendingUp,
  Clock3,
  ArrowUpRight,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import "./Dashboard.css";

const API = "http://127.0.0.1:8000/api";

const CHART_COLORS = ["#193B70", "#3C82C4"];

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function asArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.records)) return data.records;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function getMonthName(month) {
  return new Date(2026, Number(month) - 1, 1).toLocaleDateString(
    "en-IN",
    { month: "short" }
  );
}

async function getEndpoint(path) {
  const response = await fetch(`${API}${path}`);

  if (!response.ok) {
    throw new Error(
      `Request failed: ${path} (${response.status})`
    );
  }

  return response.json();
}

export default function Dashboard() {
  const [selectedDate, setSelectedDate] = useState(getLocalDate());

  const [data, setData] = useState({
    summary: null,
    attendance: [],
    leaves: [],
    payroll: [],
    payslips: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard(dateToLoad = selectedDate) {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      getEndpoint("/dashboard/summary"),
      getEndpoint(`/attendance/date/${dateToLoad}`),
      getEndpoint("/leaves"),
      getEndpoint("/payroll"),
      getEndpoint("/payslips"),
    ]);

    const [summary, attendance, leaves, payroll, payslips] =
      results;

    if (summary.status === "rejected") {
      setError(
        "Unable to load dashboard summary. Please check that your backend is running."
      );
    }

    setData({
      summary:
        summary.status === "fulfilled"
          ? summary.value
          : null,

      attendance:
        attendance.status === "fulfilled"
          ? asArray(attendance.value)
          : [],

      leaves:
        leaves.status === "fulfilled"
          ? asArray(leaves.value)
          : [],

      payroll:
        payroll.status === "fulfilled"
          ? asArray(payroll.value)
          : [],

      payslips:
        payslips.status === "fulfilled"
          ? asArray(payslips.value)
          : [],
    });

    setLoading(false);
  }

  useEffect(() => {
    loadDashboard(getLocalDate());
  }, []);

  const totalEmployees = Number(
    data.summary?.total_employees || 0
  );

  const activeEmployees = Number(
    data.summary?.active_employees || 0
  );

  const presentCount = data.attendance.filter(
    (item) =>
      String(item.status || "").toLowerCase() === "present"
  ).length;

  const onLeaveCount = data.attendance.filter(
    (item) =>
      String(item.status || "").toLowerCase() === "on leave"
  ).length;

  const pendingLeaves = data.leaves.filter(
    (item) =>
      String(item.status || "").toLowerCase() === "pending"
  ).length;

  const totalGross = data.payroll.reduce(
    (sum, item) =>
      sum + Number(item.gross_salary || 0),
    0
  );

  const totalNet = data.payroll.reduce(
    (sum, item) =>
      sum + Number(item.net_salary || 0),
    0
  );

  const totalDeductions = data.payroll.reduce(
    (sum, item) =>
      sum + Number(item.total_deductions || 0),
    0
  );

  const salaryComposition = [
    { name: "Net salary", value: totalNet },
    { name: "Deductions", value: totalDeductions },
  ].filter((item) => item.value > 0);

  const payrollTrend = useMemo(() => {
    const now = new Date();
    const months = [];

    for (let offset = 5; offset >= 0; offset--) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - offset,
        1
      );

      const month = date.getMonth() + 1;
      const year = date.getFullYear();

      const records = data.payroll.filter(
        (item) =>
          Number(item.month) === month &&
          Number(item.year) === year
      );

      months.push({
        month: date.toLocaleDateString("en-IN", {
          month: "short",
        }),

        amount: records.reduce(
          (sum, item) =>
            sum + Number(item.gross_salary || 0),
          0
        ),
      });
    }

    return months;
  }, [data.payroll]);

  const recentPayroll = [...data.payroll]
    .sort(
      (a, b) =>
        Number(b.year || 0) - Number(a.year || 0) ||
        Number(b.month || 0) - Number(a.month || 0)
    )
    .slice(0, 5);

  const payslipCount = data.payslips.length;
  const payrollCount = data.payroll.length;

  const payslipProgress =
    payrollCount > 0
      ? Math.min(
          100,
          Math.round((payslipCount / payrollCount) * 100)
        )
      : 0;

  const selectedDateLabel = new Date(
    `${selectedDate}T00:00:00`
  ).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  function handleDateChange(event) {
    const newDate = event.target.value;

    if (!newDate) return;

    setSelectedDate(newDate);
    loadDashboard(newDate);
  }

  return (
    <main className="pf-dashboard">

      {/* NAVY HEADER */}

      <section className="pf-hero">
        <div className="pf-hero-content">
          <span className="pf-hero-eyebrow">
            PAYFLOW WORKSPACE
          </span>

          <h1>Dashboard</h1>

          <p>
            Your workforce, attendance and payroll overview
            in one place.
          </p>

          <div className="pf-hero-date">
            <CalendarDays size={16} />
            <span>{selectedDateLabel}</span>
          </div>
        </div>

        <div className="pf-hero-actions">
          <label className="pf-date-picker">
            <input
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              aria-label="Select dashboard date"
            />
          </label>

          <button
            className="pf-refresh-button"
            type="button"
            onClick={() => loadDashboard(selectedDate)}
            disabled={loading}
          >
            <RefreshCw
              size={15}
              className={loading ? "pf-spinning" : ""}
            />
            Refresh
          </button>
        </div>
      </section>

      {error && (
        <div className="pf-dashboard-error">
          {error}
        </div>
      )}

      {/* KPI CARDS */}

      <section className="pf-kpi-grid">

        <article className="pf-kpi-card pf-kpi-navy">
          <div className="pf-kpi-top">
            <span>Total Employees</span>
            <span className="pf-kpi-icon">
              <Users size={20} />
            </span>
          </div>

          <strong>{loading ? "—" : totalEmployees}</strong>

          <small>{activeEmployees} active employees</small>
        </article>

        <article className="pf-kpi-card pf-kpi-blue">
          <div className="pf-kpi-top">
            <span>Present on Selected Date</span>
            <span className="pf-kpi-icon">
              <UserCheck size={20} />
            </span>
          </div>

          <strong>{loading ? "—" : presentCount}</strong>

          <small>Attendance records for selected date</small>
        </article>

        <article className="pf-kpi-card pf-kpi-slate">
          <div className="pf-kpi-top">
            <span>Pending Leave Requests</span>
            <span className="pf-kpi-icon">
              <CalendarDays size={20} />
            </span>
          </div>

          <strong>{loading ? "—" : pendingLeaves}</strong>

          <small>{onLeaveCount} on leave on selected date</small>
        </article>

        <article className="pf-kpi-card pf-kpi-deep">
          <div className="pf-kpi-top">
            <span>Total Gross Payroll</span>
            <span className="pf-kpi-icon">
              <Wallet size={20} />
            </span>
          </div>

          <strong>{loading ? "—" : money(totalGross)}</strong>

          <small>Across available payroll records</small>
        </article>

      </section>

      {/* ANALYTICS */}

      <section className="pf-dashboard-main-grid">

        <article className="pf-panel">

          <div className="pf-panel-heading">
            <div>
              <span className="pf-section-label">
                FINANCIAL ANALYTICS
              </span>

              <h2>Salary Cost Summary</h2>

              <p>
                Net salary and deductions from processed payroll.
              </p>
            </div>

            <span className="pf-panel-tag">All records</span>
          </div>

          {salaryComposition.length > 0 ? (
            <div className="pf-salary-chart-layout">

              <div className="pf-donut-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={salaryComposition}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="64%"
                      outerRadius="88%"
                      paddingAngle={3}
                    >
                      {salaryComposition.map((item, index) => (
                        <Cell
                          key={item.name}
                          fill={CHART_COLORS[index]}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      formatter={(value) => money(value)}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pf-donut-center">
                  <small>Gross payroll</small>
                  <strong>{money(totalGross)}</strong>
                </div>
              </div>

              <div className="pf-salary-legend">
                {salaryComposition.map((item, index) => (
                  <div className="pf-legend-row" key={item.name}>
                    <span
                      className="pf-legend-dot"
                      style={{
                        background: CHART_COLORS[index],
                      }}
                    />

                    <div>
                      <span>{item.name}</span>
                      <strong>{money(item.value)}</strong>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          ) : (
            <div className="pf-chart-empty">
              <CircleDollarSign size={34} />
              <strong>No payroll data yet</strong>
              <span>
                Process payroll to see the salary cost breakdown.
              </span>
            </div>
          )}

        </article>

        {/* PAYSLIP PROGRESS */}

        <article className="pf-panel pf-progress-panel">

          <div className="pf-panel-heading">
            <div>
              <span className="pf-section-label">
                PAY DOCUMENTS
              </span>

              <h2>Payslip Progress</h2>

              <p>
                Generated payslips compared with payroll records.
              </p>
            </div>
          </div>

          {payrollCount > 0 ? (
            <>
              <div
                className="pf-progress-ring"
                style={{
                  "--progress": `${payslipProgress}%`,
                }}
              >
                <div>
                  <strong>{payslipProgress}%</strong>
                  <span>Generated</span>
                </div>
              </div>

              <div className="pf-progress-stats">
                <div>
                  <strong>{payslipCount}</strong>
                  <span>Generated</span>
                </div>

                <div>
                  <strong>
                    {Math.max(0, payrollCount - payslipCount)}
                  </strong>
                  <span>Remaining</span>
                </div>

                <div>
                  <strong>{payrollCount}</strong>
                  <span>Payroll records</span>
                </div>
              </div>
            </>
          ) : (
            <div className="pf-chart-empty pf-progress-empty">
              <FileText size={34} />
              <strong>No payroll processed</strong>
              <span>
                Payslip progress will appear after payroll records
                are created.
              </span>
            </div>
          )}

        </article>

      </section>

      {/* PAYROLL HISTORY */}

      <section className="pf-dashboard-bottom-grid">

        <article className="pf-panel">

          <div className="pf-panel-heading">
            <div>
              <span className="pf-section-label">
                PAYROLL ACTIVITY
              </span>

              <h2>Recent Payroll Records</h2>

              <p>
                Latest available employee payroll records.
              </p>
            </div>
          </div>

          {recentPayroll.length > 0 ? (
            <div className="pf-table-scroll">
              <table className="pf-dashboard-table">
                <thead>
                  <tr>
                    <th>PERIOD</th>
                    <th>EMPLOYEE ID</th>
                    <th>GROSS SALARY</th>
                    <th>NET PAY</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {recentPayroll.map((item, index) => (
                    <tr
                      key={
                        item.id ||
                        `${item.employee_id}-${index}`
                      }
                    >
                      <td>
                        {item.month && item.year
                          ? `${getMonthName(item.month)} ${item.year}`
                          : "—"}
                      </td>

                      <td>{item.employee_id ?? "—"}</td>

                      <td>{money(item.gross_salary)}</td>

                      <td className="pf-table-net">
                        {money(item.net_salary)}
                      </td>

                      <td>
                        <span className="pf-status">
                          {item.status || "Recorded"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="pf-inline-empty">
              <Clock3 size={24} />
              <span>No payroll records available yet.</span>
            </div>
          )}

        </article>

        {/* MONTHLY TREND */}

        <article className="pf-panel">

          <div className="pf-panel-heading">
            <div>
              <span className="pf-section-label">
                PAYROLL ANALYTICS
              </span>

              <h2>Monthly Payroll Trend</h2>

              <p>
                Gross payroll across the last six months.
              </p>
            </div>
          </div>

          {payrollTrend.some((item) => item.amount > 0) ? (
            <div className="pf-trend-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={payrollTrend}
                  margin={{
                    top: 12,
                    right: 5,
                    left: 0,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid
                    stroke="#e9eef5"
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: "#64748b",
                      fontSize: 11,
                    }}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: "#64748b",
                      fontSize: 10,
                    }}
                    tickFormatter={(value) =>
                      value >= 100000
                        ? `₹${(value / 100000).toFixed(1)}L`
                        : `₹${value}`
                    }
                    width={55}
                  />

                  <Tooltip
                    formatter={(value) => money(value)}
                  />

                  <Bar
                    dataKey="amount"
                    name="Gross payroll"
                    fill="#193B70"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={35}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="pf-chart-empty pf-trend-empty">
              <TrendingUp size={34} />
              <strong>No trend data available</strong>
              <span>
                Monthly payroll totals will appear after payroll
                is processed.
              </span>
            </div>
          )}

        </article>

      </section>

      {/* FOOTER */}

      <footer className="pf-dashboard-footer">
        <div>
          <span className="pf-footer-icon">
            <ArrowUpRight size={18} />
          </span>

          <div>
            <strong>PayFlow HR & Payroll</strong>
            <p>Your workforce management overview.</p>
          </div>
        </div>

        <span>Data shown is based on available records.</span>
      </footer>

    </main>
  );
}
