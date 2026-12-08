
import React, { useEffect, useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

import api from "../../services/api";
import "./Reports.css";

const DEPARTMENT_COLORS = [
  "#4F46E5",
  "#06B6D4",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#F97316",
  "#64748B",
  "#84CC16",
  "#A855F7"
];

export default function Reports() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payroll, setPayroll] = useState([]);

  const [monthFilter, setMonthFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const getItems = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.items)) return data.items;
    return [];
  };

  // Load all report data from backend.
  const loadReports = async () => {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      api.get("/employees"),
      api.get("/departments"),
      api.get(`/attendance/date/${todayString}`),
      api.get("/leaves"),
      api.get("/reports/payroll")
    ]);

    const labels = [
      "Employees",
      "Departments",
      "Attendance",
      "Leave requests",
      "Payroll"
    ];

    results.forEach((result, index) => {
      if (result.status === "rejected") {
        console.error(
          `${labels[index]} report failed:`,
          result.reason
        );
      }
    });

    setEmployees(
      results[0].status === "fulfilled"
        ? getItems(results[0].value.data)
        : []
    );

    setDepartments(
      results[1].status === "fulfilled"
        ? getItems(results[1].value.data)
        : []
    );

    setAttendance(
      results[2].status === "fulfilled"
        ? getItems(results[2].value.data)
        : []
    );

    setLeaves(
      results[3].status === "fulfilled"
        ? getItems(results[3].value.data)
        : []
    );

    setPayroll(
      results[4].status === "fulfilled"
        ? getItems(results[4].value.data)
        : []
    );

    if (results.every((result) => result.status === "rejected")) {
      setError(
        "Unable to load reports. Please check your backend."
      );
    }

    setLoading(false);
  };

  useEffect(() => {
    loadReports();
  }, []);

  // Update employee status in the current page.
  const handleEmployeeStatusChange = (employeeId, newStatus) => {
    setEmployees((previousEmployees) =>
      previousEmployees.map((employee) =>
        employee.id === employeeId
          ? {
              ...employee,
              employment_status: newStatus
            }
          : employee
      )
    );
  };

  // Department ID to department name mapping.
  const departmentMap = useMemo(() => {
    const map = {};

    departments.forEach((department) => {
      map[department.id] = department.department_name;
    });

    return map;
  }, [departments]);

  // Generate available payroll months.
  const availableMonths = useMemo(() => {
    const months = new Set();

    payroll.forEach((item) => {
      if (item.year && item.month) {
        months.add(
          `${item.year}-${String(item.month).padStart(2, "0")}`
        );
      }
    });

    const currentDate = new Date();

    for (let i = 0; i < 12; i++) {
      const date = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - i,
        1
      );

      const value = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0")
      ].join("-");

      months.add(value);
    }

    return Array.from(months).sort().reverse();
  }, [payroll]);

  // Filter payroll based on selected month.
  const filteredPayroll = useMemo(() => {
    if (monthFilter === "all") {
      return payroll;
    }

    return payroll.filter((item) => {
      const itemMonth =
        `${item.year}-${String(item.month).padStart(2, "0")}`;

      return itemMonth === monthFilter;
    });
  }, [payroll, monthFilter]);

  // Payroll calculations.
  const totalGross = filteredPayroll.reduce(
    (sum, item) => sum + Number(item.gross_salary || 0),
    0
  );

  const totalDeductions = filteredPayroll.reduce(
    (sum, item) => sum + Number(item.total_deductions || 0),
    0
  );

  const totalNet = filteredPayroll.reduce(
    (sum, item) => sum + Number(item.net_salary || 0),
    0
  );

  // Attendance calculations.
  const presentCount = attendance.filter(
    (item) => item.status?.toLowerCase() === "present"
  ).length;

  const absentCount = attendance.filter(
    (item) => item.status?.toLowerCase() === "absent"
  ).length;

  const halfDayCount = attendance.filter(
    (item) => item.status?.toLowerCase() === "half day"
  ).length;

  // Leave calculations.
  const pendingLeaves = leaves.filter(
    (item) => item.status?.toLowerCase() === "pending"
  ).length;

  // Department employee count.
  const departmentSummary = useMemo(() => {
    const groups = {};

    departments.forEach((department) => {
      groups[department.id] = {
        id: department.id,
        name: department.department_name,
        count: 0
      };
    });

    employees.forEach((employee) => {
      const departmentId = employee.department_id;

      if (departmentId && groups[departmentId]) {
        groups[departmentId].count += 1;
      } else if (departmentId) {
        groups[departmentId] = {
          id: departmentId,
          name:
            employee.department_name ||
            employee.department?.department_name ||
            `Department ${departmentId}`,
          count: (groups[departmentId]?.count || 0) + 1
        };
      } else {
        groups.unassigned = {
          id: null,
          name: "Unassigned",
          count: (groups.unassigned?.count || 0) + 1
        };
      }
    });

    return Object.values(groups).sort((a, b) => {
      if (a.id === null) return 1;
      if (b.id === null) return -1;
      return a.id - b.id;
    });
  }, [employees, departments]);

  // Pie chart uses departments that have employees.
  const departmentChartData = useMemo(() => {
    return departmentSummary
      .filter((department) => department.count > 0)
      .map((department) => ({
        name: department.name,
        employees: department.count
      }));
  }, [departmentSummary]);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(Number(amount || 0));

  const formatMonth = (value) => {
    const [year, month] = value.split("-");

    return new Date(Number(year), Number(month) - 1, 1)
      .toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
      });
  };

  // Export payroll records as CSV.
  const downloadCSV = () => {
    const headers = [
      "Employee Code",
      "Employee Name",
      "Month",
      "Year",
      "Gross Salary",
      "Deductions",
      "Net Salary",
      "Status"
    ];

    const rows = filteredPayroll.length > 0
      ? filteredPayroll.map((item) => [
          item.employee_code || "",
          item.employee_name || "",
          item.month || "",
          item.year || "",
          item.gross_salary || 0,
          item.total_deductions || 0,
          item.net_salary || 0,
          item.status || ""
        ])
      : [[
          "",
          "No payroll records available",
          "",
          "",
          "",
          "",
          "",
          ""
        ]];

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "PayFlow_Payroll_Report.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  };

  // Loading screen.
  if (loading) {
    return (
      <div className="reports-page">
        <p className="report-message">
          Loading company reports...
        </p>
      </div>
    );
  }

  return (
    <div className="reports-page">

      {/* Page Header */}
      <div className="reports-header">
        <div>
          <span className="eyebrow">BUSINESS INSIGHTS</span>
          <h1>Reports & Analytics</h1>
          <p>
            Monitor your workforce, attendance, leaves and payroll.
          </p>
        </div>

        <button
          className="refresh-btn"
          onClick={loadReports}
        >
          ↻ Refresh Reports
        </button>
      </div>

      {error && (
        <div className="report-error">{error}</div>
      )}

      <div className="report-date">
        Report date: {today.toLocaleDateString("en-IN")}
      </div>

      {/* Overview Cards */}
      <section className="report-stats">

        <div className="report-stat-card">
          <span>Total Employees</span>
          <h2>{employees.length}</h2>
          <small>Registered workforce</small>
        </div>

        <div className="report-stat-card">
          <span>Present Today</span>
          <h2>{presentCount}</h2>
          <small>
            {attendance.length} attendance records today
          </small>
        </div>

        <div className="report-stat-card">
          <span>Pending Leaves</span>
          <h2>{pendingLeaves}</h2>
          <small>Awaiting approval</small>
        </div>

        <div className="report-stat-card">
          <span>Payroll Records</span>
          <h2>{filteredPayroll.length}</h2>
          <small>Records in selected period</small>
        </div>

      </section>

      {/* Department Overview - Pie Chart */}
      <section className="report-panel">

        <div className="report-panel-heading">
          <div>
            <h2>Department Overview</h2>
            <p>
              Employee distribution across departments.
            </p>
          </div>

          <span className="report-count">
            {employees.length} Total Employees
          </span>
        </div>

        {departmentChartData.length === 0 ? (
          <p className="report-empty">
            No employee records available.
          </p>
        ) : (
          <div className="department-chart-container">

            <ResponsiveContainer width="100%" height={380}>
              <PieChart>

                <Pie
                  data={departmentChartData}
                  dataKey="employees"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={65}
                  outerRadius={115}
                  paddingAngle={3}
                  label={({ percent }) =>
                    `${(percent * 100).toFixed(1)}%`
                  }
                  labelLine={false}
                >
                  {departmentChartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={
                        DEPARTMENT_COLORS[
                          index % DEPARTMENT_COLORS.length
                        ]
                      }
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value) => [
                    `${value} employees`,
                    "Employee Count"
                  ]}
                />

                <Legend
                  verticalAlign="bottom"
                  align="center"
                />

              </PieChart>
            </ResponsiveContainer>

          </div>
        )}
      </section>

      {/* Attendance Summary */}
      <section className="report-panel">

        <div className="report-panel-heading">
          <div>
            <h2>Attendance Summary</h2>
            <p>
              Attendance records for {todayString}.
            </p>
          </div>
        </div>

        <div className="attendance-summary">

          <div>
            <span>Present</span>
            <strong>{presentCount}</strong>
          </div>

          <div>
            <span>Absent</span>
            <strong>{absentCount}</strong>
          </div>

          <div>
            <span>Half Day</span>
            <strong>{halfDayCount}</strong>
          </div>

          <div>
            <span>Total Records</span>
            <strong>{attendance.length}</strong>
          </div>

        </div>
      </section>

      {/* Employee Directory */}
      <section className="report-panel">

        <div className="report-panel-heading">
          <div>
            <h2>Employee Directory</h2>
            <p>Current employee information.</p>
          </div>

          <span className="report-count">
            {employees.length} Employees
          </span>
        </div>

        <div className="report-table-wrapper">
          <table className="report-table">

            <thead>
              <tr>
                <th>Employee Code</th>
                <th>Employee Name</th>
                <th>Email</th>
                <th>Designation</th>
                <th>Department</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {employees.length === 0 ? (
                <tr>
                  <td colSpan="6" className="report-empty">
                    No employees found.
                  </td>
                </tr>
              ) : (
                employees.map((employee) => {
                  const currentStatus =
                    employee.employment_status?.toLowerCase() === "inactive"
                      ? "Inactive"
                      : "Active";

                  return (
                    <tr key={employee.id}>

                      <td>{employee.employee_code}</td>

                      <td>
                        {employee.first_name} {employee.last_name}
                      </td>

                      <td>{employee.email}</td>

                      <td>{employee.designation || "-"}</td>

                      <td>
                        {employee.department_name ||
                          employee.department?.department_name ||
                          departmentMap[employee.department_id] ||
                          employee.department_id ||
                          "Unassigned"}
                      </td>

                      <td>
                        <select
                          className={`employee-status-select ${
                            currentStatus === "Active"
                              ? "employee-status-active"
                              : "employee-status-inactive"
                          }`}
                          value={currentStatus}
                          onChange={(e) =>
                            handleEmployeeStatusChange(
                              employee.id,
                              e.target.value
                            )
                          }
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>

          </table>
        </div>
      </section>

      {/* Payroll Summary */}
      <section className="report-panel">

        <div className="report-panel-heading payroll-report-heading">
          <div>
            <h2>Payroll Summary</h2>
            <p>
              Review employee salary and payment information.
            </p>
          </div>

          <div className="report-actions">

            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
            >
              <option value="all">All Months</option>

              {availableMonths.map((month) => (
                <option value={month} key={month}>
                  {formatMonth(month)}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="export-btn"
              onClick={downloadCSV}
            >
              ↓ Export CSV
            </button>

          </div>
        </div>

        <div className="payroll-summary-cards">

          <div>
            <span>Gross Salary</span>
            <strong>{formatCurrency(totalGross)}</strong>
          </div>

          <div>
            <span>Total Deductions</span>
            <strong>{formatCurrency(totalDeductions)}</strong>
          </div>

          <div>
            <span>Net Salary</span>
            <strong>{formatCurrency(totalNet)}</strong>
          </div>

        </div>

        <div className="report-table-wrapper">
          <table className="report-table">

            <thead>
              <tr>
                <th>Employee</th>
                <th>Month</th>
                <th>Gross Salary</th>
                <th>Deductions</th>
                <th>Net Salary</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredPayroll.length === 0 ? (
                <tr>
                  <td colSpan="6" className="report-empty">
                    No processed payroll records found for this period.
                  </td>
                </tr>
              ) : (
                filteredPayroll.map((item) => (
                  <tr key={item.id ?? item.payroll_id}>

                    <td>{item.employee_name}</td>

                    <td>
                      {formatMonth(
                        `${item.year}-${String(item.month).padStart(2, "0")}`
                      )}
                    </td>

                    <td>
                      {formatCurrency(item.gross_salary)}
                    </td>

                    <td>
                      {formatCurrency(item.total_deductions)}
                    </td>

                    <td className="net-amount">
                      {formatCurrency(item.net_salary)}
                    </td>

                    <td>
                      <span className="report-status">
                        {item.status}
                      </span>
                    </td>

                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>
      </section>

      {/* Leave Overview */}
      <section className="report-panel">

        <div className="report-panel-heading">
          <div>
            <h2>Leave Overview</h2>
            <p>
              Employee leave requests and their current status.
            </p>
          </div>

          <span className="report-count">
            {leaves.length} Requests
          </span>
        </div>

        <div className="leave-summary">

          {["Pending", "Approved", "Rejected"].map((status) => (
            <div key={status}>

              <span>{status}</span>

              <strong>
                {leaves.filter(
                  (item) =>
                    item.status?.toLowerCase() === status.toLowerCase()
                ).length}
              </strong>

            </div>
          ))}

        </div>
      </section>

    </div>
  );
}
