
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Building2, UserCheck, CalendarDays, UserPlus,
  Hourglass, CalendarCheck, Clock3, Wallet, FileText,
  Folder, Package, ChartNoAxesCombined,
  RefreshCw, ArrowRight, CheckCircle2, BriefcaseBusiness,
  TrendingUp, XCircle
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
  Line, LineChart, Area, AreaChart
} from "recharts";
import "./Dashboard.css";

const API = import.meta.env.PROD
  ? "/api"
  : "http://127.0.0.1:8000/api";

const COLORS = [
  "#7138e8", "#60a5fa", "#20c997", "#f59e0b",
  "#ec4899", "#8b5cf6", "#14b8a6", "#f97316"
];

const asArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.records)) return value.records;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value || 0));

const getDate = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getMonthLabel = (date) =>
  date.toLocaleDateString("en-IN", { month: "short" });

const getEmployeeName = (employee) =>
  `${employee.first_name || ""} ${employee.last_name || ""}`.trim();

async function getEndpoint(path) {
  const token = localStorage.getItem("payflow_token");
  const response = await fetch(`${API}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });

  if (!response.ok) {
    throw new Error(`${path}: ${response.status}`);
  }

  return response.json();
}

function readLocalDocuments() {
  try {
    const records = JSON.parse(
      localStorage.getItem("payflow_documents") || "[]"
    );
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

function MetricCard({ icon: Icon, title, value, subtitle, color }) {
  return (
    <article className={`pf-new-metric ${color}`}>
      <div className="pf-new-metric-icon">
        <Icon size={23} strokeWidth={2.2} />
      </div>
      <div className="pf-new-metric-copy">
        <span>{title}</span>
        <strong>{value}</strong>
        {subtitle && <small>{subtitle}</small>}
      </div>
    </article>
  );
}

function ModuleCard({ icon: Icon, title, value, subtitle, color, to, onClick }) {
  return (
    <button
      type="button"
      className={`pf-module-stat ${color}`}
      onClick={() => onClick(to)}
    >
      <span className="pf-module-stat-icon">
        <Icon size={22} />
      </span>
      <span className="pf-module-stat-copy">
        <strong>{title}</strong>
        <b>{value}</b>
        <small>{subtitle}</small>
      </span>
    </button>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Selected dashboard date: defaults to today.
  const [selectedDate, setSelectedDate] = useState(getDate());

  const [data, setData] = useState({
    employees: [],
    departments: [],
    attendance: [],
    leaves: [],
    payroll: [],
    payslips: [],
    recruitment: [],
    timesheets: [],
    assets: [],
    performance: [],
    documents: readLocalDocuments()
  });

  // ========================================
  // LOAD DASHBOARD DATA
  // ========================================

  const loadDashboard = async () => {
    setLoading(true);
    setError("");

    const paths = [
      "/employees",
      "/departments",
      `/attendance/date/${selectedDate}`,
      "/leaves",
      "/payroll",
      "/payslips",
      "/recruitment",
      "/timesheets",
      "/assets",
      "/performance"
    ];

    const results = await Promise.allSettled(
      paths.map((path) => getEndpoint(path))
    );

    const values = results.map((result) =>
      result.status === "fulfilled" ? asArray(result.value) : []
    );

    if (results.slice(0, 6).every((result) => result.status === "rejected")) {
      setError(
        "Unable to load dashboard data. Please check your backend connection."
      );
    }

    setData({
      employees: values[0],
      departments: values[1],
      attendance: values[2],
      leaves: values[3],
      payroll: values[4],
      payslips: values[5],
      recruitment: values[6],
      timesheets: values[7],
      assets: values[8],
      performance: values[9],
      documents: readLocalDocuments()
    });

    setLoading(false);
  };

  // Reload data whenever the selected date changes.
  useEffect(() => {
    loadDashboard();
  }, [selectedDate]);

  // ========================================
  // EMPLOYEE STATISTICS
  // ========================================

  const totalEmployees = data.employees.length;

  const activeEmployees = data.employees.filter((item) =>
    String(item.status || "active").toLowerCase() === "active"
  ).length;

  // ========================================
  // ATTENDANCE STATISTICS
  // ========================================

  const presentToday = data.attendance.filter((item) =>
    String(item.status || "").toLowerCase() === "present"
  ).length;

  const onLeaveToday = data.attendance.filter((item) =>
    ["on leave", "leave"].includes(
      String(item.status || "").toLowerCase()
    )
  ).length;

  // ========================================
  // LEAVE STATISTICS
  // ========================================

  const pendingLeaves = data.leaves.filter((item) =>
    String(item.status || "").toLowerCase() === "pending"
  ).length;

  // ========================================
  // DOCUMENT STATISTICS
  // ========================================

  const pendingDocuments = data.documents.filter((item) =>
    String(item.status || "pending").toLowerCase() === "pending"
  ).length;

  const verifiedDocuments = data.documents.filter((item) =>
    String(item.status || "").toLowerCase() === "verified"
  ).length;

  // ========================================
  // PERFORMANCE STATISTICS
  // ========================================

  const pendingPerformance = data.performance.filter((item) =>
    ["pending", "in progress", "draft"].includes(
      String(item.status || "").toLowerCase()
    )
  ).length;

  // ========================================
  // RECRUITMENT STATISTICS
  // ========================================

  const pendingRecruitment = data.recruitment.filter((item) =>
    ["pending", "shortlisting", "under review"].includes(
      String(item.status || "").toLowerCase()
    )
  ).length;

  // ========================================
  // PAYROLL STATISTICS
  // ========================================

  const totalGross = data.payroll.reduce(
    (sum, item) => sum + Number(item.gross_salary || 0),
    0
  );

  // ========================================
  // TIMESHEET STATISTICS
  // ========================================

  const totalHours = data.timesheets.reduce(
    (sum, item) =>
      sum + Number(item.hours || item.total_hours || 0),
    0
  );

  // ========================================
  // ASSET STATISTICS
  // ========================================

  const totalAssets = data.assets.length;

  // ========================================
  // PAYSLIP PROGRESS
  // ========================================

  const payslipProgress = data.payroll.length
    ? Math.min(
        100,
        Math.round(
          (data.payslips.length / data.payroll.length) * 100
        )
      )
    : 0;

  // ========================================
  // PENDING APPROVALS
  // ========================================

  const pendingApprovals =
    pendingLeaves +
    pendingDocuments +
    pendingPerformance +
    pendingRecruitment;

  // ========================================
  // DEPARTMENT DISTRIBUTION
  // ========================================

  const departmentData = useMemo(() => {
    const counts = data.departments.map((department) => {
      const name =
        department.department_name ||
        department.name ||
        "Department";

      const count = data.employees.filter(
        (employee) =>
          String(employee.department_id) ===
          String(department.id)
      ).length;

      return { name, value: count };
    });

    const assigned = counts.reduce(
      (sum, item) => sum + item.value,
      0
    );

    const unassigned = Math.max(
      0,
      totalEmployees - assigned
    );

    if (unassigned) {
      counts.push({ name: "Others", value: unassigned });
    }

    return counts.filter((item) => item.value > 0);
  }, [data.departments, data.employees, totalEmployees]);

  // ========================================
  // DATE HELPER
  // ========================================

  function getDateFor(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  // ========================================
  // ATTENDANCE TREND
  // ========================================

  const attendanceTrend = useMemo(() => {
    const days = [];

    // Build the seven-day range ending on the selected date.
    const endDate = new Date(`${selectedDate}T00:00:00`);

    for (let offset = 6; offset >= 0; offset--) {
      const date = new Date(endDate);
      date.setDate(date.getDate() - offset);

      const label = date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short"
      });

      const dayRecords = data.attendance.filter((item) => {
        const rawDate = item.date || item.attendance_date || "";

        return String(rawDate).slice(0, 10) === getDateFor(date);
      });

      const present = dayRecords.filter((item) =>
        String(item.status || "").toLowerCase() === "present"
      ).length;

      const percent = dayRecords.length
        ? Math.round((present / dayRecords.length) * 100)
        : 0;

      days.push({ day: label, attendance: percent });
    }

    return days;
  }, [data.attendance, selectedDate]);

  // ========================================
  // PAYROLL TREND
  // ========================================

  const payrollTrend = useMemo(() => {
    const months = [];

    for (let offset = 5; offset >= 0; offset--) {
      const date = new Date(`${selectedDate}T00:00:00`);

      date.setDate(1);
      date.setMonth(date.getMonth() - offset);

      const month = date.getMonth() + 1;
      const year = date.getFullYear();

      const amount = data.payroll
        .filter((item) =>
          Number(item.month) === month &&
          Number(item.year) === year
        )
        .reduce(
          (sum, item) => sum + Number(item.gross_salary || 0),
          0
        );

      months.push({
        month: getMonthLabel(date),
        amount
      });
    }

    return months;
  }, [data.payroll, selectedDate]);

  // ========================================
  // RECENT ACTIVITIES
  // ========================================

  const recentActivities = [
    ...data.employees.slice(-1).map((item) => ({
      icon: Users,
      title: "New Employee Added",
      description: `${
        getEmployeeName(item) || "An employee"
      } has been added to the employee list.`,
      time: "Employee record"
    })),

    ...data.leaves.slice(-1).map((item) => ({
      icon: CalendarDays,
      title: "Leave Request",
      description: `${
        item.employee_name || item.employee || "An employee"
      } submitted a leave request.`,
      time: "Leave module"
    })),

    ...data.payroll.slice(-1).map((item) => ({
      icon: Wallet,
      title: "Payroll Processed",
      description: "A payroll record is available in the system.",
      time: "Payroll module"
    })),

    ...data.documents.slice(-1).map((item) => ({
      icon: Folder,
      title: "Document Uploaded",
      description: `${
        item.employeeName || "An employee"
      } uploaded ${item.name || "a document"}.`,
      time: "Documents module"
    }))
  ].slice(0, 4);

  // ========================================
  // QUICK ACCESS LINKS
  // ========================================

  const quickLinks = [
    {
      title: "Employees",
      icon: Users,
      color: "purple",
      to: "/employees"
    },
    {
      title: "Recruitment",
      icon: UserPlus,
      color: "pink",
      to: "/recruitment"
    },
    {
      title: "Departments",
      icon: Building2,
      color: "blue",
      to: "/departments"
    },
    {
      title: "Attendance",
      icon: CalendarCheck,
      color: "green",
      to: "/attendance"
    },
    {
      title: "Timesheet",
      icon: Clock3,
      color: "violet",
      to: "/timesheet"
    },
    {
      title: "Leaves",
      icon: CalendarDays,
      color: "yellow",
      to: "/leaves"
    },
    {
      title: "Payroll",
      icon: Wallet,
      color: "green",
      to: "/payroll"
    },
    {
      title: "Payslips",
      icon: FileText,
      color: "blue",
      to: "/payslips"
    },
    {
      title: "Documents",
      icon: Folder,
      color: "pink",
      to: "/documents"
    },
    {
      title: "Assets",
      icon: Package,
      color: "violet",
      to: "/assets-inventory"
    },
    {
      title: "Performance",
      icon: ChartNoAxesCombined,
      color: "teal",
      to: "/performance"
    },
    {
      title: "Reports",
      icon: TrendingUp,
      color: "purple",
      to: "/reports"
    }
  ];

  // ========================================
  // MODULE STATISTICS
  // ========================================

  const moduleStats = [
    {
      title: "Attendance",
      value: data.attendance.length
        ? `${Math.round(
            (presentToday / data.attendance.length) * 100
          )}%`
        : "—",
      subtitle: "Present on Selected Date",
      icon: CalendarCheck,
      color: "purple",
      to: "/attendance"
    },
    {
      title: "Timesheets",
      value: totalHours || "—",
      subtitle: "Hours This Week",
      icon: Clock3,
      color: "blue",
      to: "/timesheet"
    },
    {
      title: "Leaves",
      value: pendingLeaves,
      subtitle: "Pending Requests",
      icon: CalendarDays,
      color: "yellow",
      to: "/leaves"
    },
    {
      title: "Payroll",
      value: money(totalGross),
      subtitle: "Current Month Gross",
      icon: Wallet,
      color: "green",
      to: "/payroll"
    },
    {
      title: "Payslips",
      value: `${payslipProgress}%`,
      subtitle: "Generated",
      icon: FileText,
      color: "blue",
      to: "/payslips"
    },
    {
      title: "Documents",
      value: pendingDocuments,
      subtitle: "Pending Verification",
      icon: Folder,
      color: "pink",
      to: "/documents"
    },
    {
      title: "Assets",
      value: totalAssets,
      subtitle: "Total Assets",
      icon: Package,
      color: "violet",
      to: "/assets-inventory"
    },
    {
      title: "Performance",
      value: pendingPerformance,
      subtitle: "Reviews Pending",
      icon: ChartNoAxesCombined,
      color: "teal",
      to: "/performance"
    }
  ];

  // ========================================
  // SELECTED DATE DISPLAY
  // ========================================

  const dateLabel = new Date(
    `${selectedDate}T00:00:00`
  ).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  // ========================================
  // DASHBOARD UI
  // ========================================

  return (
    <main className="pf-dashboard-new">

      {/* Dashboard heading only. Global controls stay in MainLayout. */}

      <header className="pf-dashboard-topbar">
        <div>
          <span>PAYFLOW WORKSPACE</span>
          <h1>Dashboard</h1>
        </div>
      </header>

      <section className="pf-dashboard-content">

        {/* WELCOME BANNER AND DATE PICKER */}

        <section className="pf-welcome-banner">
          <div>
            <h2>Welcome back, Rukmini Vasanth 👋</h2>
            <p>
              Here's your complete HR & Payroll overview.
              Manage your people, payroll, and operations in one place.
            </p>
          </div>

          <label
            className="pf-welcome-date"
            title="Select dashboard date"
          >
            <CalendarDays size={17} />

            <input
              type="date"
              value={selectedDate}
              max={getDate()}
              onChange={(event) => {
                if (event.target.value) {
                  setSelectedDate(event.target.value);
                }
              }}
              aria-label="Select dashboard date"
              style={{
                width: "145px",
                border: "none",
                outline: "none",
                background: "transparent",
                color: "inherit",
                font: "inherit",
                fontWeight: 750,
                cursor: "pointer"
              }}
            />
          </label>

          <div className="pf-welcome-art">
            <ChartNoAxesCombined size={72} />
            <Users size={30} />
          </div>
        </section>

        {error && (
          <div className="pf-dashboard-error">
            <XCircle size={17} />
            {error}
          </div>
        )}

        {/* KPI CARDS */}

        <section className="pf-dashboard-kpis">
          <MetricCard
            icon={Users}
            title="Total Employees"
            value={loading ? "—" : totalEmployees}
            color="purple"
          />

          <MetricCard
            icon={Building2}
            title="Departments"
            value={loading ? "—" : data.departments.length}
            color="blue"
          />

          <MetricCard
            icon={CheckCircle2}
            title="Active Employees"
            value={loading ? "—" : activeEmployees}
            color="green"
          />

          <MetricCard
            icon={CalendarDays}
            title="On Leave (Selected Date)"
            value={loading ? "—" : onLeaveToday}
            color="yellow"
          />

          <MetricCard
            icon={UserPlus}
            title="New Recruits"
            value={loading ? "—" : data.recruitment.length}
            color="pink"
          />

          <MetricCard
            icon={Hourglass}
            title="Pending Approvals"
            value={loading ? "—" : pendingApprovals}
            color="violet"
          />
        </section>

        {/* MODULE STATISTICS */}

        <section className="pf-dashboard-module-stats">
          {moduleStats.map((item) => (
            <ModuleCard
              key={item.title}
              {...item}
              onClick={navigate}
            />
          ))}
        </section>

        {/* DASHBOARD CHARTS */}

        <section className="pf-dashboard-charts">

          {/* DEPARTMENT DISTRIBUTION */}

          <article className="pf-dashboard-panel pf-department-panel">
            <h3>Employee Distribution by Department</h3>

            {departmentData.length ? (
              <div className="pf-department-chart">

                <div className="pf-department-donut">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={departmentData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="62%"
                        outerRadius="92%"
                        paddingAngle={2}
                      >
                        {departmentData.map((item, index) => (
                          <Cell
                            key={item.name}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="pf-donut-label">
                    <strong>{totalEmployees}</strong>
                    <span>Employees</span>
                  </div>
                </div>

                <div className="pf-department-legend">
                  {departmentData.map((item, index) => (
                    <div key={item.name}>
                      <i
                        style={{
                          background: COLORS[index % COLORS.length]
                        }}
                      />
                      <span>{item.name}</span>
                      <b>{item.value}</b>
                    </div>
                  ))}
                </div>

              </div>
            ) : (
              <div className="pf-dashboard-empty">
                No department data available.
              </div>
            )}
          </article>

          {/* ATTENDANCE TREND */}

          <article className="pf-dashboard-panel">
            <div className="pf-panel-title-row">
              <h3>Attendance Trend (7 Days Ending Selected Date)</h3>

              <span className="pf-chart-pill">
                {data.attendance.length
                  ? `${Math.round(
                      (presentToday / data.attendance.length) * 100
                    )}% Selected Date`
                  : "No data"}
              </span>
            </div>

            <div className="pf-line-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={attendanceTrend}>
                  <defs>
                    <linearGradient
                      id="attendanceFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#7138e8"
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="100%"
                        stopColor="#7138e8"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="#edf0f7"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip formatter={(value) => `${value}%`} />

                  <Area
                    type="monotone"
                    dataKey="attendance"
                    stroke="#7138e8"
                    strokeWidth={3}
                    fill="url(#attendanceFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>

          {/* PAYROLL TREND */}

          <article className="pf-dashboard-panel">
            <div className="pf-panel-title-row">
              <h3>Payroll Trend (6 Months)</h3>
              <span className="pf-chart-pill">
                {money(totalGross)}
              </span>
            </div>

            <div className="pf-line-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={payrollTrend}
                  margin={{
                    top: 8,
                    right: 4,
                    left: -12,
                    bottom: 0
                  }}
                >
                  <CartesianGrid
                    stroke="#edf0f7"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tickFormatter={(value) =>
                      value >= 100000
                        ? `${(value / 100000).toFixed(1)}L`
                        : value
                    }
                    tick={{ fontSize: 10, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip formatter={(value) => money(value)} />

                  <Bar
                    dataKey="amount"
                    fill="#7138e8"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={38}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>

        </section>

        {/* BOTTOM DASHBOARD SECTIONS */}

        <section className="pf-dashboard-bottom">

          {/* RECENT ACTIVITIES */}

          <article className="pf-dashboard-panel pf-activities-panel">
            <div className="pf-panel-title-row">
              <h3>Recent Activities</h3>

              <button
                type="button"
                onClick={() => navigate("/reports")}
              >
                View All
                <ArrowRight size={15} />
              </button>
            </div>

            {recentActivities.length ? (
              recentActivities.map((item, index) => {
                const Icon = item.icon;

                return (
                  <div
                    className="pf-activity-row"
                    key={`${item.title}-${index}`}
                  >
                    <span className={`pf-activity-icon tone-${index}`}>
                      <Icon size={19} />
                    </span>

                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.description}</p>
                    </div>

                    <small>{item.time}</small>
                  </div>
                );
              })
            ) : (
              <div className="pf-dashboard-empty">
                Recent activities will appear here.
              </div>
            )}
          </article>

          {/* PENDING ACTIONS */}

          <article className="pf-dashboard-panel pf-pending-panel">
            <div className="pf-panel-title-row">
              <h3>Pending Actions</h3>

              <button
                type="button"
                onClick={() => navigate("/reports")}
              >
                View All
                <ArrowRight size={15} />
              </button>
            </div>

            {[
              {
                title: "Leave Requests Awaiting Approval",
                count: pendingLeaves,
                icon: CalendarDays,
                to: "/leaves",
                color: "purple"
              },
              {
                title: "Documents Pending Verification",
                count: pendingDocuments,
                icon: Folder,
                to: "/documents",
                color: "blue"
              },
              {
                title: "Performance Reviews Pending",
                count: pendingPerformance,
                icon: ChartNoAxesCombined,
                to: "/performance",
                color: "yellow"
              },
              {
                title: "Recruitment Shortlisting Pending",
                count: pendingRecruitment,
                icon: UserPlus,
                to: "/recruitment",
                color: "pink"
              }
            ].map((item) => {
              const Icon = item.icon;

              return (
                <button
                  className="pf-pending-row"
                  key={item.title}
                  onClick={() => navigate(item.to)}
                  type="button"
                >
                  <span className={`pf-pending-icon ${item.color}`}>
                    <Icon size={18} />
                  </span>

                  <strong>
                    {item.count} {item.title}
                  </strong>

                  <ArrowRight size={16} />
                </button>
              );
            })}
          </article>

          {/* QUICK ACCESS */}

          <article className="pf-dashboard-panel pf-quick-panel">
            <h3>Quick Access</h3>

            <div className="pf-quick-grid">
              {quickLinks.map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.title}
                    className={`pf-quick-link ${item.color}`}
                    onClick={() => navigate(item.to)}
                    type="button"
                  >
                    <Icon size={24} />
                    <span>{item.title}</span>
                  </button>
                );
              })}
            </div>
          </article>

        </section>

        {/* DASHBOARD FOOTER */}

        <footer className="pf-dashboard-footer">
          <span>
            <strong>PayFlow HR & Payroll</strong>
            <small>Your workforce management overview.</small>
          </span>

          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw
              size={15}
              className={loading ? "pf-refresh-spin" : ""}
            />
            Refresh dashboard
          </button>
        </footer>

      </section>
    </main>
  );
}
