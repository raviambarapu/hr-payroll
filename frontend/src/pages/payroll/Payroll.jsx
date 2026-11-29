import React, { useEffect, useMemo, useState } from "react";

import {
  Users,
  Wallet,
  CircleDollarSign,
  MinusCircle,
  CalendarDays,
  Search,
  RefreshCw,
  FileText,
  Play,
  Check,
  MoreVertical,
  ChevronDown
} from "lucide-react";

import api from "../../services/api";
import "./Payroll.css";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  }).format(Number(value || 0));

const getItems = (data) => {
  if (Array.isArray(data)) return data;
  return data?.items || data?.employees || data?.data || [];
};

export default function Payroll() {
  const [employees, setEmployees] = useState([]);
  const [payroll, setPayroll] = useState([]);

  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const month = Number(selectedDate.slice(5, 7));
  const year = Number(selectedDate.slice(0, 4));

  const monthName = new Date(year, month - 1, 1)
    .toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric"
    });

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [employeeResponse, payrollResponse] =
        await Promise.all([
          api.get("/employees"),
          api.get("/payroll")
        ]);

      setEmployees(getItems(employeeResponse.data));
      setPayroll(getItems(payrollResponse.data));
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.detail ||
        "Unable to load payroll information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const monthRecords = useMemo(
    () =>
      payroll.filter(
        (item) =>
          Number(item.month) === month &&
          Number(item.year) === year
      ),
    [payroll, month, year]
  );

  const totals = useMemo(
    () =>
      monthRecords.reduce(
        (result, item) => ({
          gross: result.gross + Number(item.gross_salary || 0),
          deductions:
            result.deductions +
            Number(item.total_deductions || 0),
          net: result.net + Number(item.net_salary || 0)
        }),
        { gross: 0, deductions: 0, net: 0 }
      ),
    [monthRecords]
  );

  const statusCounts = useMemo(() => {
    const counts = {
      Draft: 0,
      Processed: 0,
      Paid: 0
    };

    monthRecords.forEach((item) => {
      const status = String(item.status || "").toLowerCase();

      if (status === "draft") counts.Draft += 1;
      if (status === "processed") counts.Processed += 1;
      if (status === "paid") counts.Paid += 1;
    });

    return counts;
  }, [monthRecords]);

  const totalStatusRecords =
    statusCounts.Draft +
    statusCounts.Processed +
    statusCounts.Paid;

  const draftPercent = totalStatusRecords
    ? (statusCounts.Draft / totalStatusRecords) * 100
    : 0;

  const processedPercent = totalStatusRecords
    ? (statusCounts.Processed / totalStatusRecords) * 100
    : 0;

  const paidPercent = totalStatusRecords
    ? (statusCounts.Paid / totalStatusRecords) * 100
    : 0;

  const employeeName = (item) => {
    if (item.employee_name) return item.employee_name;

    const employee = employees.find(
      (emp) => Number(emp.id) === Number(item.employee_id)
    );

    return employee
      ? `${employee.first_name || ""} ${employee.last_name || ""}`.trim()
      : `Employee #${item.employee_id}`;
  };

  const employeeCode = (item) => {
    if (item.employee_code) return item.employee_code;

    const employee = employees.find(
      (emp) => Number(emp.id) === Number(item.employee_id)
    );

    return (
      employee?.employee_code ||
      `ID: ${item.employee_id}`
    );
  };

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    return monthRecords.filter((item) => {
      const name = employeeName(item).toLowerCase();
      const code = employeeCode(item).toLowerCase();

      const matchesSearch =
        !query ||
        name.includes(query) ||
        code.includes(query) ||
        String(item.employee_id).includes(query);

      const matchesStatus =
        statusFilter === "All" ||
        String(item.status).toLowerCase() ===
          statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [monthRecords, search, statusFilter, employees]);

  const createPayroll = async (type) => {
    if (processing || loading) return;

    if (!selectedDate) {
      setError("Please select a payroll month.");
      return;
    }

    const label =
      type === "Draft" ? "save draft payroll" : "run payroll";

    if (
      !window.confirm(
        `Are you sure you want to ${label} for ${monthName}?`
      )
    ) {
      return;
    }

    setProcessing(true);
    setError("");
    setMessage("");

    try {
      const endpoint =
        type === "Draft" ? "/payroll/draft" : "/payroll/run";

      const response = await api.post(endpoint, {
        month,
        year
      });

      const result = response.data || {};

      setMessage(
        `${result.message || "Payroll completed."} Created: ${result.created_count ?? 0}. Skipped: ${result.skipped_count ?? 0}.`
      );

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to create payroll."
      );
    } finally {
      setProcessing(false);
    }
  };

  const updateStatus = async (item, newStatus) => {
    if (!item.id || updatingId !== null) return;

    const confirmed = window.confirm(
      newStatus === "Paid"
        ? `Confirm that salary payment has been completed for ${employeeName(item)}?`
        : `Process the draft payroll for ${employeeName(item)}?`
    );

    if (!confirmed) return;

    setUpdatingId(item.id);
    setError("");
    setMessage("");

    try {
      const response = await api.patch(
        `/payroll/${item.id}/status`,
        { status: newStatus }
      );

      setMessage(
        response.data?.message ||
        `Payroll status updated to ${newStatus}.`
      );

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to update payroll status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const statusClass = (status) => {
    const value = String(status || "Draft").toLowerCase();
    return `payroll-badge payroll-badge-${value}`;
  };

  return (
    <main className="payroll-page">

      {/* HEADER */}
      <header className="payroll-header">
        <div>
          <h1>Payroll Management</h1>
          <p>
            Manage employee salaries, monthly payroll and payment records from one workspace.
          </p>
        </div>

        <button
          className="payroll-refresh"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {/* ALERTS */}
      {error && (
        <div className="payroll-alert payroll-alert-error">
          {error}
        </div>
      )}

      {message && (
        <div className="payroll-alert payroll-alert-success">
          {message}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <section className="payroll-summary">

        <article className="payroll-summary-card payroll-card-primary">
          <div className="payroll-summary-icon">
            <Users size={25} />
          </div>
          <div>
            <span>Total Employees</span>
            <h2>{loading ? "—" : employees.length}</h2>
            <small>Registered employees</small>
          </div>
        </article>

        <article className="payroll-summary-card payroll-card-blue">
          <div className="payroll-summary-icon">
            <Wallet size={25} />
          </div>
          <div>
            <span>Gross Payroll</span>
            <h2>{loading ? "—" : money(totals.gross)}</h2>
            <small>Before deductions</small>
          </div>
        </article>

        <article className="payroll-summary-card payroll-card-pink">
          <div className="payroll-summary-icon">
            <MinusCircle size={25} />
          </div>
          <div>
            <span>Total Deductions</span>
            <h2>{loading ? "—" : money(totals.deductions)}</h2>
            <small>Recorded deductions</small>
          </div>
        </article>

        <article className="payroll-summary-card payroll-card-green">
          <div className="payroll-summary-icon">
            <CircleDollarSign size={25} />
          </div>
          <div>
            <span>Net Payroll</span>
            <h2>{loading ? "—" : money(totals.net)}</h2>
            <small>Take-home salary</small>
          </div>
        </article>

      </section>

      {/* PROCESSING AND STATUS */}
      <section className="payroll-middle-grid">

        <div className="payroll-panel process-panel">
          <div className="panel-heading">
            <div className="panel-heading-icon">
              <CalendarDays size={24} />
            </div>
            <div>
              <h2>Process Monthly Payroll</h2>
              <p>Select a payroll month and choose an action.</p>
            </div>
          </div>

          <div className="process-fields">

            <div className="process-field">
              <label htmlFor="payroll-month">
                Payroll Month
              </label>
              <div className="process-input">
                <CalendarDays size={19} />
                <input
                  id="payroll-month"
                  type="month"
                  value={`${year}-${String(month).padStart(2, "0")}`}
                  onChange={(event) => {
                    if (event.target.value) {
                      setSelectedDate(`${event.target.value}-01`);
                    }
                  }}
                />
              </div>
            </div>

            <div className="process-field">
              <label>Registered Employees</label>
              <div className="process-input employee-count">
                <Users size={19} />
                <strong>
                  {loading ? "Loading..." : `${employees.length} Employees`}
                </strong>
              </div>
            </div>

          </div>

          <div className="process-actions">
            <button
              className="button-draft"
              onClick={() => createPayroll("Draft")}
              disabled={processing || loading}
            >
              <FileText size={18} />
              Save Draft
            </button>

            <button
              className="button-run"
              onClick={() => createPayroll("Processed")}
              disabled={processing || loading}
            >
              <Play size={17} fill="currentColor" />
              {processing ? "Processing..." : "Run Monthly Payroll"}
            </button>
          </div>

          <div className="process-note">
            <FileText size={15} />
            Payroll is calculated using eligible employees and their saved salary structures.
          </div>
        </div>

        {/* STATUS OVERVIEW */}
        <div className="payroll-panel status-panel">
          <div className="panel-heading status-heading">
            <div className="panel-heading-icon">
              <FileText size={23} />
            </div>
            <h2>Payroll Status Overview</h2>
          </div>

          <div className="status-content">
            <div
              className="status-donut"
              style={{
                background: `conic-gradient(
                  #f4c64f 0% ${draftPercent}%,
                  #2674f5 ${draftPercent}% ${draftPercent + processedPercent}%,
                  #20b96b ${draftPercent + processedPercent}% 100%
                )`
              }}
            >
              <div className="status-donut-inner">
                <strong>{totalStatusRecords}</strong>
                <span>Employees</span>
              </div>
            </div>

            <div className="status-legend">

              <div className="legend-row">
                <span className="legend-dot dot-draft" />
                <span>Draft</span>
                <strong>{statusCounts.Draft}</strong>
              </div>

              <div className="legend-row">
                <span className="legend-dot dot-processed" />
                <span>Processed</span>
                <strong>{statusCounts.Processed}</strong>
              </div>

              <div className="legend-row">
                <span className="legend-dot dot-paid" />
                <span>Paid</span>
                <strong>{statusCounts.Paid}</strong>
              </div>

            </div>
          </div>
        </div>

      </section>

      {/* EMPLOYEE PAYROLL TABLE */}
      <section className="payroll-panel employee-payroll-panel">

        <div className="employee-table-heading">
          <div className="panel-heading">
            <div className="panel-heading-icon">
              <Wallet size={23} />
            </div>
            <div>
              <h2>Employee Payroll Details</h2>
              <p>Payroll records for {monthName}.</p>
            </div>
          </div>

          <span className="record-count">
            {filteredRecords.length} Records
          </span>
        </div>

        <div className="table-toolbar">
          <div className="payroll-search">
            <Search size={19} />
            <input
              placeholder="Search employee name, ID or code..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <label className="status-select">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Processed">Processed</option>
              <option value="Paid">Paid</option>
            </select>
            <ChevronDown size={16} />
          </label>
        </div>

        <div className="payroll-table-wrap">
          <table className="payroll-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>PAY PERIOD</th>
                <th>GROSS SALARY</th>
                <th>DEDUCTIONS</th>
                <th>NET SALARY</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="table-empty">
                    Loading payroll records...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan="7" className="table-empty">
                    No payroll records found for this month and filter.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => {
                  const name = employeeName(item);
                  const status = String(item.status || "Draft").toLowerCase();

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="employee-info">
                          <div className="employee-avatar">
                            {name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <strong>{name}</strong>
                            <small>{employeeCode(item)}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        {new Date(year, month - 1, 1).toLocaleDateString(
                          "en-IN",
                          { month: "short", year: "numeric" }
                        )}
                      </td>

                      <td>{money(item.gross_salary)}</td>
                      <td>{money(item.total_deductions)}</td>
                      <td className="net-salary">
                        {money(item.net_salary)}
                      </td>

                      <td>
                        <span className={statusClass(item.status)}>
                          {item.status || "Draft"}
                        </span>
                      </td>

                      <td>
                        {status === "draft" && (
                          <button
                            className="row-action process-row-action"
                            disabled={updatingId === item.id}
                            onClick={() => updateStatus(item, "Processed")}
                          >
                            {updatingId === item.id ? "Updating..." : "Process"}
                          </button>
                        )}

                        {status === "processed" && (
                          <button
                            className="row-action paid-row-action"
                            disabled={updatingId === item.id}
                            onClick={() => updateStatus(item, "Paid")}
                          >
                            <Check size={15} />
                            {updatingId === item.id ? "Updating..." : "Mark Paid"}
                          </button>
                        )}

                        {status === "paid" && (
                          <span className="completed-label">
                            <Check size={15} /> Completed
                          </span>
                        )}

                        {!["draft", "processed", "paid"].includes(status) && (
                          <span className="completed-label">
                            {item.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </section>

      <footer className="payroll-footer">
        PayFlow HR & Payroll Management
      </footer>

    </main>
  );
}
