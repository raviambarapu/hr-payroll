
import React, { useEffect, useState } from "react";
import api from "../../services/api";
import "./Payroll.css";

export default function Payroll() {
  const [employees, setEmployees] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [month, setMonth] = useState("2026-11");

  useEffect(() => {
    loadPayrollData();
  }, []);

  const loadPayrollData = async () => {
    try {
      const [employeeRes, payrollRes] = await Promise.all([
        api.get("/employees"),
        api.get("/payroll")
      ]);

      const employeeData = Array.isArray(employeeRes.data)
        ? employeeRes.data
        : employeeRes.data.items || [];

      const payrollData = Array.isArray(payrollRes.data)
        ? payrollRes.data
        : payrollRes.data.items || [];

      setEmployees(employeeData);
      setPayroll(payrollData);
    } catch (error) {
      console.error("Payroll loading error:", error);
    } finally {
      setLoading(false);
    }
  };

  const totalGross = payroll.reduce(
    (sum, item) => sum + Number(item.gross_salary || 0), 0
  );

  const totalDeductions = payroll.reduce(
    (sum, item) => sum + Number(item.total_deductions || 0), 0
  );

  const totalNet = payroll.reduce(
    (sum, item) => sum + Number(item.net_salary || 0), 0
  );

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    }).format(amount);

  const handleRunPayroll = () => {
    alert(
      "Payroll processing API is not connected yet. " +
      "No salaries have been processed."
    );
  };

  return (
    <div className="payroll-page">
      <div className="payroll-heading">
        <div>
          <span className="eyebrow">COMPENSATION</span>
          <h1>Payroll Management</h1>
          <p>Prepare, process and review employee salaries.</p>
        </div>
      </div>

      <div className="payroll-stats">
        <div className="payroll-stat-card">
          <span>Total Employees</span>
          <h2>{employees.length}</h2>
          <small>Registered employees</small>
        </div>

        <div className="payroll-stat-card">
          <span>Gross Payroll</span>
          <h2>{formatCurrency(totalGross)}</h2>
          <small>Before deductions</small>
        </div>

        <div className="payroll-stat-card">
          <span>Total Deductions</span>
          <h2 className="deduction-color">
            {formatCurrency(totalDeductions)}
          </h2>
          <small>Tax and other deductions</small>
        </div>

        <div className="payroll-stat-card">
          <span>Net Payroll</span>
          <h2 className="net-color">
            {formatCurrency(totalNet)}
          </h2>
          <small>Take-home salary</small>
        </div>
      </div>

      <div className="payroll-process-card">
        <div className="payroll-section-heading">
          <div>
            <h2>Process Monthly Payroll</h2>
            <p>Select a month to prepare the payroll run.</p>
          </div>
          <span className="payroll-icon">₹</span>
        </div>

        <div className="payroll-process-form">
          <div className="payroll-field">
            <label>Payroll Month</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>

          <div className="payroll-field">
            <label>Employees</label>
            <input
              value={`${employees.length} Employees`}
              readOnly
            />
          </div>

          <button
            className="run-payroll-btn"
            onClick={handleRunPayroll}
          >
            Run Payroll
          </button>
        </div>
      </div>

      <div className="payroll-table-card">
        <div className="payroll-section-heading">
          <div>
            <h2>Employee Payroll Details</h2>
            <p>Review salary and deduction details.</p>
          </div>
          <span className="payroll-record-count">
            {payroll.length} Records
          </span>
        </div>

        {loading ? (
          <div className="payroll-empty">Loading payroll records...</div>
        ) : payroll.length === 0 ? (
          <div className="payroll-empty">
            <div className="empty-payroll-icon">₹</div>
            <h3>No Payroll Records Found</h3>
            <p>
              Payroll records will appear here after they are
              created and saved.
            </p>
          </div>
        ) : (
          <div className="payroll-table-wrapper">
            <table className="payroll-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Gross Salary</th>
                  <th>Deductions</th>
                  <th>Net Salary</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {payroll.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.employee_name ||
                        `Employee #${item.employee_id}`}
                    </td>
                    <td>{formatCurrency(item.gross_salary || 0)}</td>
                    <td>{formatCurrency(item.total_deductions || 0)}</td>
                    <td className="net-salary">
                      {formatCurrency(item.net_salary || 0)}
                    </td>
                    <td>
                      <span className="payroll-status">
                        {item.status || "Pending"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
