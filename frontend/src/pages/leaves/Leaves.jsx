
import React, { useEffect, useState } from "react";
import api from "../../services/api";
import "./Leaves.css";

function Leaves() {
  const [employees, setEmployees] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaves, setLeaves] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    employee_id: "",
    leave_type_id: "",
    start_date: "",
    end_date: "",
    reason: ""
  });

  // =========================================
  // LOAD DATA WHEN PAGE OPENS
  // =========================================

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [employeeRes, leaveRes, typeRes] =
        await Promise.all([
          api.get("/employees"),
          api.get("/leaves"),
          api.get("/leaves/types")
        ]);

      // Employees
      const employeeData = Array.isArray(employeeRes.data)
        ? employeeRes.data
        : employeeRes.data?.items || [];

      setEmployees(employeeData);

      // Saved leave requests
      setLeaves(leaveRes.data?.items || []);

      // REAL leave types from PostgreSQL
      const types = typeRes.data?.items || [];

      setLeaveTypes(types);

      if (types.length === 0) {
        setError(
          "No leave types found in the database. Please add leave types first."
        );
      }
    } catch (err) {
      console.error("Loading leave data failed:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load leave information. Please check the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================================
  // HANDLE INPUT CHANGES
  // =========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));

    setError("");
    setSuccess("");
  };

  // =========================================
  // SUBMIT LEAVE REQUEST
  // =========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.employee_id ||
      !form.leave_type_id ||
      !form.start_date ||
      !form.end_date ||
      !form.reason.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (form.end_date < form.start_date) {
      setError("End date cannot be before start date.");
      return;
    }

    // Confirm selected leave type exists in API data
    const selectedType = leaveTypes.find(
      (type) => Number(type.id) === Number(form.leave_type_id)
    );

    if (!selectedType) {
      setError(
        "Invalid leave type. Please refresh the page and select again."
      );
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        employee_id: Number(form.employee_id),
        leave_type_id: Number(selectedType.id),
        start_date: form.start_date,
        end_date: form.end_date,
        reason: form.reason.trim()
      };

      const response = await api.post("/leaves", payload);

      setSuccess(
        response.data?.message ||
        "Leave request submitted successfully."
      );

      setForm({
        employee_id: "",
        leave_type_id: "",
        start_date: "",
        end_date: "",
        reason: ""
      });

      // Reload records from PostgreSQL
      await loadData();

      // Keep success message visible after reload
      setSuccess(
        response.data?.message ||
        "Leave request submitted successfully."
      );

    } catch (err) {
      console.error("Leave submission failed:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to submit leave request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================
  // APPROVE OR REJECT LEAVE REQUEST
  // =========================================

  const handleLeaveDecision = async (leaveId, status) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${status.toLowerCase()} this leave request?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      setUpdatingId(leaveId);

      const response = await api.put(
        `/leaves/${leaveId}/status`,
        { status }
      );

      setSuccess(
        response.data?.message ||
        `Leave request ${status.toLowerCase()} successfully.`
      );

      await loadData();

      setSuccess(
        response.data?.message ||
        `Leave request ${status.toLowerCase()} successfully.`
      );

    } catch (err) {
      console.error("Leave status update failed:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to update leave status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // =========================================
  // SUMMARY CALCULATIONS
  // =========================================

  const pending = leaves.filter(
    (leave) => leave.status === "Pending"
  ).length;

  const approved = leaves.filter(
    (leave) => leave.status === "Approved"
  ).length;

  const rejected = leaves.filter(
    (leave) => leave.status === "Rejected"
  ).length;

  // =========================================
  // FRONTEND UI
  // =========================================

  return (
    <div className="leaves-page">

      {/* PAGE HEADING */}

      <div className="leaves-heading">
        <div>
          <span className="page-eyebrow">TIME OFF</span>

          <h1>Leave Management</h1>

          <p>
            Review leave requests and manage employee time off.
          </p>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}

      {success && (
        <div className="attendance-message success">
          {success}
        </div>
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <div className="attendance-message error">
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}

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

        {/* APPLY FOR LEAVE */}

        <section className="leave-form-card">

          <div className="section-heading">
            <h2>Apply for Leave</h2>

            <p>
              Fill in the details to submit a leave request.
            </p>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="leave-form-grid">

              {/* EMPLOYEE */}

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
                    <option
                      key={employee.id}
                      value={employee.id}
                    >
                      {employee.first_name} {employee.last_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* LEAVE TYPE */}

              <div className="form-field">
                <label>Leave Type *</label>

                <select
                  name="leave_type_id"
                  value={form.leave_type_id}
                  onChange={handleChange}
                  required
                  disabled={loading || leaveTypes.length === 0}
                >
                  <option value="">
                    {loading
                      ? "Loading leave types..."
                      : leaveTypes.length === 0
                      ? "No leave types available"
                      : "Select leave type"}
                  </option>

                  {leaveTypes.map((type) => (
                    <option
                      key={type.id}
                      value={type.id}
                    >
                      {type.leave_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* START DATE */}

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

              {/* END DATE */}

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

              {/* REASON */}

              <div className="form-field full-width">
                <label>Reason for Leave *</label>

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  placeholder="Enter reason for leave..."
                  rows="4"
                  maxLength={500}
                  required
                />
              </div>

            </div>

            <button
              className="submit-leave-btn"
              type="submit"
              disabled={
                submitting ||
                loading ||
                leaveTypes.length === 0
              }
            >
              {submitting
                ? "Submitting..."
                : "Submit Leave Request"}
            </button>

          </form>

        </section>

        {/* LEAVE HISTORY */}

        <section className="leave-history-card">

          <div className="section-heading">
            <h2>Leave History</h2>

            <p>
              Review and manage employee leave requests.
            </p>
          </div>

          {loading ? (

            <div className="leave-empty">
              Loading leave records...
            </div>

          ) : leaves.length === 0 ? (

            <div className="leave-empty">
              <h3>No leave requests yet</h3>

              <p>
                Submitted leave requests will appear here.
              </p>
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

                      <td>
                        <span
                          className={`leave-status ${leave.status?.toLowerCase()}`}
                        >
                          {leave.status}
                        </span>
                      </td>

                      <td>

                        {leave.status === "Pending" ? (

                          <div className="leave-actions">

                            <button
                              type="button"
                              className="approve-btn"
                              disabled={updatingId === leave.id}
                              onClick={() =>
                                handleLeaveDecision(
                                  leave.id,
                                  "Approved"
                                )
                              }
                            >
                              {updatingId === leave.id
                                ? "Updating..."
                                : "✓ Approve"}
                            </button>

                            <button
                              type="button"
                              className="reject-btn"
                              disabled={updatingId === leave.id}
                              onClick={() =>
                                handleLeaveDecision(
                                  leave.id,
                                  "Rejected"
                                )
                              }
                            >
                              {updatingId === leave.id
                                ? "Updating..."
                                : "✕ Reject"}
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
