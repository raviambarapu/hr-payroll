// Payroll.jsx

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
  ChevronDown,
  TrendingUp,
  Calculator,
  Download,
  Eye
} from "lucide-react";

import api from "../../services/api";
import "./Payroll.css";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value || 0));

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
};

const getItems = (data) => {
  if (Array.isArray(data)) return data;
  return data?.items || data?.employees || data?.records || data?.data || [];
};

export default function Payroll() {
  const [employees, setEmployees] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [selectedDate, setSelectedDate] = useState(today());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [employeeId, setEmployeeId] = useState("");
  const [salary, setSalary] = useState({
    basic: "",
    hra: "",
    allowances: "",
    bonus: "",
    pf: "",
    professionalTax: "",
    otherDeductions: ""
  });
  const [calculated, setCalculated] = useState(false);

  const month = Number(selectedDate.slice(5, 7));
  const year = Number(selectedDate.slice(0, 4));

  const monthName = new Date(year, month - 1, 1).toLocaleDateString(
    "en-IN",
    { month: "long", year: "numeric" }
  );

  const selectedEmployee = employees.find(
    (emp) => String(emp.id) === String(employeeId)
  );

  const gross =
    Number(salary.basic || 0) +
    Number(salary.hra || 0) +
    Number(salary.allowances || 0) +
    Number(salary.bonus || 0);

  const deductions =
    Number(salary.pf || 0) +
    Number(salary.professionalTax || 0) +
    Number(salary.otherDeductions || 0);

  const net = gross - deductions;

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [empRes, payrollRes] = await Promise.all([
        api.get("/employees"),
        api.get("/payroll")
      ]);

      setEmployees(getItems(empRes.data));
      setPayroll(getItems(payrollRes.data));
    } catch (err) {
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
        (acc, item) => ({
          gross: acc.gross + Number(item.gross_salary || 0),
          deductions:
            acc.deductions + Number(item.total_deductions || 0),
          net: acc.net + Number(item.net_salary || 0)
        }),
        { gross: 0, deductions: 0, net: 0 }
      ),
    [monthRecords]
  );

  const statusCounts = {
    Draft: monthRecords.filter(
      (x) => String(x.status).toLowerCase() === "draft"
    ).length,
    Processed: monthRecords.filter(
      (x) => String(x.status).toLowerCase() === "processed"
    ).length,
    Paid: monthRecords.filter(
      (x) => String(x.status).toLowerCase() === "paid"
    ).length
  };

  const totalRecords =
    statusCounts.Draft + statusCounts.Processed + statusCounts.Paid;

  const employeeName = (item) => {
    if (item.employee_name) return item.employee_name;

    const emp = employees.find(
      (x) => Number(x.id) === Number(item.employee_id)
    );

    return emp
      ? `${emp.first_name || ""} ${emp.last_name || ""}`.trim()
      : `Employee #${item.employee_id}`;
  };

  const employeeCode = (item) => {
    if (item.employee_code) return item.employee_code;

    const emp = employees.find(
      (x) => Number(x.id) === Number(item.employee_id)
    );

    return emp?.employee_code || `ID: ${item.employee_id}`;
  };

  const filteredRecords = monthRecords.filter((item) => {
    const query = search.toLowerCase();
    const matchesSearch =
      employeeName(item).toLowerCase().includes(query) ||
      employeeCode(item).toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "All" ||
      String(item.status).toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const updateSalary = (field, value) => {
    setSalary((prev) => ({ ...prev, [field]: value }));
    setCalculated(false);
    setError("");
  };

  const resetCalculator = () => {
    setEmployeeId("");
    setSalary({
      basic: "",
      hra: "",
      allowances: "",
      bonus: "",
      pf: "",
      professionalTax: "",
      otherDeductions: ""
    });
    setCalculated(false);
  };

  const calculateSalary = () => {
    const invalid = Object.values(salary).some(
      (v) => v !== "" && (!Number.isFinite(Number(v)) || Number(v) < 0)
    );

    if (!employeeId) {
      setError("Please select an employee.");
      return;
    }

    if (invalid || net < 0) {
      setError("Enter valid amounts. Deductions cannot exceed gross salary.");
      return;
    }

    setError("");
    setCalculated(true);
  };

  const saveManualPayroll = async () => {
    if (!calculated || !employeeId) {
      setError("Calculate the salary before saving.");
      return;
    }

    if (!window.confirm(`Save payroll for ${employeeName({
      employee_id: employeeId
    })} for ${monthName}?`)) return;

    setProcessing(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post("/payroll/manual", {
        employee_id: Number(employeeId),
        month,
        year,
        gross_salary: Number(gross.toFixed(2)),
        total_deductions: Number(deductions.toFixed(2)),
        net_salary: Number(net.toFixed(2))
      });

      setMessage(response.data?.message || "Payroll saved successfully.");
      await loadData();
      resetCalculator();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to save manual payroll."
      );
    } finally {
      setProcessing(false);
    }
  };

  const createPayroll = async (type) => {
    if (processing || loading) return;

    if (!employees.length) {
      setError("Please add employees first.");
      return;
    }

    const action = type === "Draft" ? "save draft payroll" : "run payroll";

    if (!window.confirm(`Are you sure you want to ${action} for ${monthName}?`)) {
      return;
    }

    setProcessing(true);
    setError("");
    setMessage("");

    try {
      const endpoint =
        type === "Draft" ? "/payroll/draft" : "/payroll/run";

      const response = await api.post(endpoint, { month, year });
      const result = response.data || {};

      setMessage(
        `${result.message || "Payroll completed."} Created: ${
          result.created_count ?? 0
        }. Skipped: ${result.skipped_count ?? 0}.`
      );

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to process payroll."
      );
    } finally {
      setProcessing(false);
    }
  };

  const updateStatus = async (record, newStatus) => {
    const current = String(record.status || "Draft");

    const transitions = {
      Draft: ["Processed"],
      Processed: ["Paid"],
      Paid: []
    };

    if (!transitions[current]?.includes(newStatus)) {
      setError(`Cannot change ${current} to ${newStatus}.`);
      return;
    }

    const prompt =
      newStatus === "Paid"
        ? `Confirm that payment of ${money(record.net_salary)} to ${employeeName(record)} has actually been completed?`
        : `Move ${employeeName(record)} payroll to Processed?`;

    if (!window.confirm(prompt)) return;

    setUpdatingId(record.id);
    setError("");
    setMessage("");

    try {
      const response = await api.patch(
        `/payroll/${record.id}/status`,
        { status: newStatus }
      );

      setMessage(
        response.data?.message || `Payroll status updated to ${newStatus}.`
      );

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to update payroll status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const statusClass = (status) =>
    `payroll-badge payroll-badge-${String(status || "Draft").toLowerCase()}`;

  return (
    <main className="payroll-page">
      <header className="payroll-header">
        <div>
          <span className="payroll-eyebrow">PAYFLOW / FINANCE</span>
          <h1>Payroll</h1>
          <p>Manage payroll, salaries, taxes and employee payments.</p>
        </div>

        <div className="payroll-header-actions">
          <input
            type="month"
            value={`${year}-${String(month).padStart(2, "0")}`}
            onChange={(e) => {
              if (e.target.value) {
                setSelectedDate(`${e.target.value}-01`);
              }
            }}
          />

          <button className="payroll-refresh" onClick={loadData}>
            <RefreshCw size={16} /> Refresh
          </button>

          <button
            className="button-run"
            onClick={() => createPayroll("Processed")}
            disabled={processing || loading}
          >
            <Play size={16} /> Run Payroll
          </button>
        </div>
      </header>

      {error && <div className="payroll-alert payroll-alert-error">{error}</div>}
      {message && (
        <div className="payroll-alert payroll-alert-success">{message}</div>
      )}

      <section className="payroll-summary">
        <article className="payroll-summary-card payroll-card-primary">
          <div className="payroll-summary-icon"><Users /></div>
          <div><span>Total Employees</span><h2>{employees.length}</h2><small>Registered employees</small></div>
        </article>

        <article className="payroll-summary-card payroll-card-blue">
          <div className="payroll-summary-icon"><Wallet /></div>
          <div><span>Total Payroll</span><h2>{money(totals.gross)}</h2><small>Gross salary</small></div>
        </article>

        <article className="payroll-summary-card payroll-card-pink">
          <div className="payroll-summary-icon"><MinusCircle /></div>
          <div><span>Total Deductions</span><h2>{money(totals.deductions)}</h2><small>Employee deductions</small></div>
        </article>

        <article className="payroll-summary-card payroll-card-green">
          <div className="payroll-summary-icon"><CircleDollarSign /></div>
          <div><span>Net Payout</span><h2>{money(totals.net)}</h2><small>Take-home salary</small></div>
        </article>
      </section>

      <section className="payroll-dashboard-grid">
        <div className="payroll-panel">
          <div className="panel-heading">
            <div className="panel-heading-icon"><TrendingUp /></div>
            <div><h2>Payroll Summary</h2><p>Gross salary and net payout for {monthName}</p></div>
          </div>

          <div className="payroll-chart-legend">
            <span><i className="chart-dot gross-dot" /> Gross Salary</span>
            <span><i className="chart-dot deduction-dot" /> Deductions</span>
            <span><i className="chart-dot net-dot" /> Net Salary</span>
          </div>

          <div className="payroll-chart">
            {monthRecords.length ? monthRecords.slice(0, 12).map((item) => {
              const max = Math.max(
                ...monthRecords.map((x) => Number(x.gross_salary || 0)),
                1
              );
              return (
                <div className="chart-column" key={item.id}>
                  <div className="chart-bars">
                    <div
                      className="chart-bar gross-bar"
                      style={{ height: `${Number(item.gross_salary || 0) / max * 100}%` }}
                      title={`Gross: ${money(item.gross_salary)}`}
                    />
                    <div
                      className="chart-bar net-bar"
                      style={{ height: `${Number(item.net_salary || 0) / max * 100}%` }}
                      title={`Net: ${money(item.net_salary)}`}
                    />
                  </div>
                  <small>{employeeName(item).split(" ")[0]}</small>
                </div>
              );
            }) : <p className="chart-empty">No payroll data for this month.</p>}
          </div>
        </div>

        <div className="payroll-panel">
          <div className="panel-heading">
            <div className="panel-heading-icon"><CircleDollarSign /></div>
            <div><h2>Payment Status</h2><p>{totalRecords} payroll records</p></div>
          </div>

          <div className="payment-status-bar">
            <span style={{ width: `${totalRecords ? statusCounts.Paid / totalRecords * 100 : 0}%` }} />
            <span style={{ width: `${totalRecords ? statusCounts.Processed / totalRecords * 100 : 0}%` }} />
            <span style={{ width: `${totalRecords ? statusCounts.Draft / totalRecords * 100 : 0}%` }} />
          </div>

          <div className="payment-status-list">
            <p><i className="paid-dot" /> Paid <strong>{statusCounts.Paid}</strong></p>
            <p><i className="processed-dot" /> Processed <strong>{statusCounts.Processed}</strong></p>
            <p><i className="draft-dot" /> Draft <strong>{statusCounts.Draft}</strong></p>
          </div>
        </div>
      </section>

      <section className="payroll-panel salary-calculator-panel">
        <div className="panel-heading">
          <div className="panel-heading-icon"><Calculator /></div>
          <div><h2>Salary Calculator</h2><p>Calculate an employee's monthly salary.</p></div>
        </div>

        <div className="salary-calculator-content">
          <div className="salary-calculator-field">
            <label>Select Employee</label>
            <select value={employeeId} onChange={(e) => {
              setEmployeeId(e.target.value);
              setCalculated(false);
            }}>
              <option value="">Choose employee</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.employee_code || emp.id} - {emp.first_name} {emp.last_name}
                </option>
              ))}
            </select>
          </div>

          {selectedEmployee && (
            <div className="salary-employee-details">
              <div><span>Employee</span><strong>{selectedEmployee.first_name} {selectedEmployee.last_name}</strong></div>
              <div><span>Employee ID</span><strong>{selectedEmployee.employee_code || selectedEmployee.id}</strong></div>
              <div><span>Department</span><strong>{selectedEmployee.department_name || "—"}</strong></div>
              <div><span>Designation</span><strong>{selectedEmployee.designation || "—"}</strong></div>
            </div>
          )}

          <div className="salary-input-section">
            <h3>Earnings</h3>
            <div className="salary-input-grid">
              {[
                ["basic", "Basic Salary"],
                ["hra", "HRA"],
                ["allowances", "Other Allowances"],
                ["bonus", "Bonus"]
              ].map(([field, label]) => (
                <div className="salary-calculator-field" key={field}>
                  <label>{label} (₹)</label>
                  <input type="number" min="0" value={salary[field]} onChange={(e) => updateSalary(field, e.target.value)} placeholder={`Enter ${label}`} />
                </div>
              ))}
            </div>
          </div>

          <div className="salary-input-section">
            <h3>Deductions</h3>
            <div className="salary-input-grid">
              {[
                ["pf", "Employee PF"],
                ["professionalTax", "Professional Tax"],
                ["otherDeductions", "Other Deductions"]
              ].map(([field, label]) => (
                <div className="salary-calculator-field" key={field}>
                  <label>{label} (₹)</label>
                  <input type="number" min="0" value={salary[field]} onChange={(e) => updateSalary(field, e.target.value)} placeholder={`Enter ${label}`} />
                </div>
              ))}
            </div>
          </div>

          <div className="salary-calculator-actions">
            <button className="button-run" onClick={calculateSalary}>
              <Calculator size={16} /> Calculate Salary
            </button>
            <button className="button-draft" onClick={resetCalculator}>Reset</button>
          </div>

          {calculated && (
            <div className="salary-calculation-result">
              <h3>Salary Calculation</h3>
              <div className="salary-result-row"><span>Gross Salary</span><strong>{money(gross)}</strong></div>
              <div className="salary-result-row"><span>Total Deductions</span><strong>{money(deductions)}</strong></div>
              <div className="salary-result-row salary-net-result"><span>Net Take-Home</span><strong>{money(net)}</strong></div>
              <button className="button-run" onClick={saveManualPayroll} disabled={processing}>
                <Check size={16} /> {processing ? "Saving..." : "Save & Create Payroll"}
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="payroll-panel employee-payroll-panel">
        <div className="employee-table-heading">
          <div className="panel-heading">
            <div className="panel-heading-icon"><Users /></div>
            <div><h2>Employee Summary</h2><p>Payroll records for {monthName}</p></div>
          </div>
          <span className="record-count">{filteredRecords.length} Records</span>
        </div>

        <div className="table-toolbar">
          <div className="payroll-search">
            <Search size={17} />
            <input
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <label className="status-select">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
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
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="table-empty">Loading payroll...</td></tr>
              ) : filteredRecords.length === 0 ? (
                <tr><td colSpan="6" className="table-empty">No payroll records found.</td></tr>
              ) : filteredRecords.map((item) => {
                const current = item.status || "Draft";
                const options = {
                  Draft: ["Draft", "Processed"],
                  Processed: ["Processed", "Paid"],
                  Paid: ["Paid"]
                };

                return (
                  <tr key={item.id}>
                    <td>
                      <div className="employee-info">
                        <div className="employee-avatar">{employeeName(item).charAt(0)}</div>
                        <div><strong>{employeeName(item)}</strong><small>{employeeCode(item)}</small></div>
                      </div>
                    </td>
                    <td>{monthName}</td>
                    <td>{money(item.gross_salary)}</td>
                    <td>{money(item.total_deductions)}</td>
                    <td className="net-salary">{money(item.net_salary)}</td>
                    <td>
                      <select
                        className={`payroll-status-select ${statusClass(current)}`}
                        value={current}
                        disabled={updatingId === item.id}
                        onChange={(e) => updateStatus(item, e.target.value)}
                      >
                        {(options[current] || [current]).map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="payroll-footer">
        <span>PayFlow HR & Payroll</span>
        <span>Payroll Management</span>
      </footer>
    </main>
  );
}