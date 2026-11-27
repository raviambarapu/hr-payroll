
import React, { useEffect, useState } from "react";
import api from "../../services/api";
import "./Leaves.css";

function Leaves() {
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    employee_id: "",
    leave_type: "Casual Leave",
    start_date: "",
    end_date: "",
    reason: ""
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [employeeRes, leaveRes] = await Promise.all([
        api.get("/employees"),
        api.get("/leaves")
      ]);

      setEmployees(
        Array.isArray(employeeRes.data)
          ? employeeRes.data
          : employeeRes.data.items || []
      );

      setLeaves(leaveRes.data.items || []);
    } catch (error) {
      console.error("Unable to load leave data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Handle form input changes
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // Submit leave request (frontend preview)
  const handleSubmit = (e) => {
    e.preventDefault();

    if (
      !form.employee_id ||
      !form.start_date ||
      !form.end_date ||
      !form.reason.trim()
    ) {
      alert("Please complete all fields.");
      return;
    }

    if (form.end_date < form.start_date) {
      alert("End date cannot be before start date.");
      return;
    }

    const employee = employees.find(
      (emp) => String(emp.id) === form.employee_id
    );

    const newLeave = {
      id: Date.now(),
      employee_id: Number(form.employee_id),
      employee_name: employee
        ? `${employee.first_name} ${employee.last_name}`
        : "Employee",
      leave_type: form.leave_type,
      start_date: form.start_date,
      end_date: form.end_date,
      reason: form.reason,
      status: "Pending"
    };

    setLeaves((previous) => [newLeave, ...previous]);

    setForm({
      employee_id: "",
      leave_type: "Casual Leave",
      start_date: "",
      end_date: "",
      reason: ""
    });

    alert("Leave request added to the preview.");
  };

  // Approve or reject leave request
  const handleLeaveDecision = (leaveId, status) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${status.toLowerCase()} this leave request?`
    );

    if (!confirmed) return;

    setLeaves((previous) =>
      previous.map((leave) =>
        leave.id === leaveId
          ? { ...leave, status: status }
          : leave
      )
    );

    alert(`Leave request ${status.toLowerCase()} successfully.`);
  };

  // Summary calculations
  const pending = leaves.filter(
    (leave) => leave.status === "Pending"
  ).length;

  const approved = leaves.filter(
    (leave) => leave.status === "Approved"
  ).length;

  const rejected = leaves.filter(
    (leave) => leave.status === "Rejected"
  ).length;

  return (
    <div className="leaves-page">

      {/* Page Heading */}
      <div className="leaves-heading">
        <div>
          <span className="page-eyebrow">TIME OFF</span>
          <h1>Leave Management</h1>
          <p>Review leave requests and manage employee time off.</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="leave-stats">

        <div className="leave-stat-card">
          <span>Total Requests</span>
          <h2>{leaves.length}</h2>
        </div>

        <div className="leave-stat-card">
          <span>Pending</span>
          <h2 className="pending-number">{pending}</h2>
        </div>

        <div className="leave-stat-card">
          <span>Approved</span>
          <h2 className="approved-number">{approved}</h2>
        </div>

        <div className="leave-stat-card">
          <span>Rejected</span>
          <h2 className="rejected-number">{rejected}</h2>
        </div>

      </div>

      <div className="leave-content">

        {/* Apply Leave Form */}
        <section className="leave-form-card">

          <div className="section-heading">
            <h2>Apply for Leave</h2>
            <p>Fill in the details to submit a leave request.</p>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="leave-form-grid">

              <div className="form-field">
                <label>Employee Name *</label>

                <select
                  name="employee_id"
                  value={form.employee_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select employee</option>

                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.first_name} {employee.last_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Leave Type *</label>

                <select
                  name="leave_type"
                  value={form.leave_type}
                  onChange={handleChange}
                >
                  <option>Casual Leave</option>
                  <option>Sick Leave</option>
                  <option>Annual Leave</option>
                  <option>Unpaid Leave</option>
                  <option>Emergency Leave</option>
                </select>
              </div>

              <div className="form-field">
                <label>Start Date *</label>

                <input
                  type="date"
                  name="start_date"
                  value={form.start_date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-field">
                <label>End Date *</label>

                <input
                  type="date"
                  name="end_date"
                  value={form.end_date}
                  min={form.start_date || undefined}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-field full-width">
                <label>Reason for Leave *</label>

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  placeholder="Enter reason for leave..."
                  rows="4"
                  required
                />
              </div>

            </div>

            <button
              className="submit-leave-btn"
              type="submit"
            >
              Submit Leave Request
            </button>

          </form>
        </section>

        {/* Leave History */}
        <section className="leave-history-card">

          <div className="section-heading">
            <h2>Leave History</h2>
            <p>Review and manage employee leave requests.</p>
          </div>

          {loading ? (
            <div className="leave-empty">
              Loading leave records...
            </div>
          ) : leaves.length === 0 ? (
            <div className="leave-empty">
              <h3>No leave requests yet</h3>
              <p>Submitted leave requests will appear here.</p>
            </div>
          ) : (

            <div className="leave-table-wrapper">

              <table className="leave-table">

                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Leave Type</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>

                  {leaves.map((leave) => (

                    <tr key={leave.id}>

                      <td>
                        {leave.employee_name || "Employee"}
                      </td>

                      <td>{leave.leave_type}</td>

                      <td>{leave.start_date}</td>

                      <td>{leave.end_date}</td>

                      <td>{leave.reason}</td>

                      {/* Status */}
                      <td>
                        <span
                          className={`leave-status ${
                            leave.status?.toLowerCase()
                          }`}
                        >
                          {leave.status}
                        </span>
                      </td>

                      {/* Approve and Reject Buttons */}
                      <td>
                        {leave.status === "Pending" ? (

                          <div className="leave-actions">

                            <button
                              type="button"
                              className="approve-btn"
                              onClick={() =>
                                handleLeaveDecision(
                                  leave.id,
                                  "Approved"
                                )
                              }
                            >
                              ✓ Approve
                            </button>

                            <button
                              type="button"
                              className="reject-btn"
                              onClick={() =>
                                handleLeaveDecision(
                                  leave.id,
                                  "Rejected"
                                )
                              }
                            >
                              ✕ Reject
                            </button>

                          </div>

                        ) : (

                          <span className="completed-action">
                            {leave.status === "Approved"
                              ? "✓ Approved"
                              : "✕ Rejected"}
                          </span>

                        )}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

      </div>

    </div>
  );
}

export default Leaves;
