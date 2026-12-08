
import { useCallback, useEffect, useState } from "react";
import "./Attendance.css";

import {
  CalendarDays,
  Clock,
  Users,
  CheckCircle,
  RefreshCw
} from "lucide-react";

import api from "../../services/api";

// Get today's date in YYYY-MM-DD format using local time
const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const initialForm = {
  employee_id: "",
  attendance_date: getToday(),
  check_in: "09:00",
  check_out: "18:00",
  status: "Present",
  remarks: ""
};

export default function Attendance() {
  const today = getToday();

  const [employees, setEmployees] = useState([]);
  const [attendance, setAttendance] = useState([]);

  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load employees
  const loadEmployees = useCallback(async () => {
    try {
      const response = await api.get("/employees");

      setEmployees(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      console.error("Employee loading error:", err);
      throw new Error(
        err.response?.data?.detail || "Unable to load employees."
      );
    }
  }, []);

  // Load attendance records
  const loadAttendance = useCallback(async () => {
    try {
      const response = await api.get("/attendance");

      setAttendance(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      console.error("Attendance loading error:", err);
      throw new Error(
        err.response?.data?.detail ||
        "Unable to load attendance records."
      );
    }
  }, []);

  // Load data when page opens
  useEffect(() => {
    const loadPageData = async () => {
      try {
        setError("");

        await Promise.all([
          loadEmployees(),
          loadAttendance()
        ]);
      } catch (err) {
        setError(err.message);
      }
    };

    loadPageData();
  }, [loadEmployees, loadAttendance]);

  // Handle form changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));

    setMessage("");
    setError("");
  };

  // Refresh attendance records
  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      setError("");
      setMessage("");

      await Promise.all([
        loadEmployees(),
        loadAttendance()
      ]);

      setMessage("Attendance records refreshed successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshing(false);
    }
  };

  // Save attendance
  const handleSubmit = async (event) => {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!form.employee_id) {
      setError("Please select an employee.");
      return;
    }

    if (!form.attendance_date) {
      setError("Please select an attendance date.");
      return;
    }

    const isAbsentOrLeave =
      form.status === "Absent" ||
      form.status === "On Leave";

    if (!isAbsentOrLeave && !form.check_in) {
      setError("Please enter the check-in time.");
      return;
    }

    if (!isAbsentOrLeave && !form.check_out) {
      setError("Please enter the check-out time.");
      return;
    }

    if (
      !isAbsentOrLeave &&
      form.check_in &&
      form.check_out &&
      form.check_out < form.check_in
    ) {
      setError(
        "Check-out time cannot be earlier than check-in time."
      );
      return;
    }

    const payload = {
      employee_id: Number(form.employee_id),
      attendance_date: form.attendance_date,
      check_in: isAbsentOrLeave ? null : form.check_in,
      check_out: isAbsentOrLeave ? null : form.check_out,
      status: form.status,
      remarks: form.remarks.trim() || null
    };

    try {
      setLoading(true);

      await api.post("/attendance", payload);

      setMessage("Attendance saved successfully!");

      setForm({
        ...initialForm,
        attendance_date: getToday()
      });

      await loadAttendance();
    } catch (err) {
      console.error("Attendance save error:", err);

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to save attendance. Please check the entered details."
      );
    } finally {
      setLoading(false);
    }
  };

  // Today's attendance counts
  const todayRecords = attendance.filter(
    (item) => item.attendance_date === today
  );

  const presentCount = todayRecords.filter(
    (item) => item.status === "Present"
  ).length;

  const absentCount = todayRecords.filter(
    (item) => item.status === "Absent"
  ).length;

  const leaveCount = todayRecords.filter(
    (item) => item.status === "On Leave"
  ).length;

  const halfDayCount = todayRecords.filter(
    (item) => item.status === "Half Day"
  ).length;

  return (
    <div className="attendance-page">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <span className="eyebrow">TIME & ATTENDANCE</span>

          <h1>Attendance Management</h1>

          <p>
            Record and monitor employee daily attendance.
          </p>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw size={16} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Success Message */}
      {message && (
        <div className="attendance-message success">
          {message}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="attendance-message error">
          {error}
        </div>
      )}

      {/* Attendance Statistics */}
      <div className="stats-grid attendance-stats">

        <div className="panel">
          <Users size={22} />

          <p>Total Employees</p>

          <h2>{employees.length}</h2>
        </div>

        <div className="panel">
          <CheckCircle size={22} />

          <p>Present Today</p>

          <h2>{presentCount}</h2>
        </div>

        <div className="panel">
          <CalendarDays size={22} />

          <p>Absent Today</p>

          <h2>{absentCount}</h2>
        </div>

        <div className="panel">
          <Clock size={22} />

          <p>On Leave Today</p>

          <h2>{leaveCount}</h2>
        </div>

      </div>

      {/* Attendance Form */}
      <section className="panel attendance-form-panel">

        <div className="panel-heading">
          <div>
            <h2>Mark Employee Attendance</h2>

            <p>
              Enter the employee's daily attendance details.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>

          <div className="attendance-form-grid">

            {/* Employee */}
            <div className="form-group">
              <label htmlFor="employee_id">
                Employee *
              </label>

              <select
                id="employee_id"
                name="employee_id"
                value={form.employee_id}
                onChange={handleChange}
                required
              >
                <option value="">Select Employee</option>

                {employees.map((employee) => (
                  <option
                    key={employee.id}
                    value={employee.id}
                  >
                    {employee.employee_code} -{" "}
                    {employee.first_name} {employee.last_name}
                  </option>
                ))}
              </select>
            </div>

            {/* Attendance Date */}
            <div className="form-group">
              <label htmlFor="attendance_date">
                Attendance Date *
              </label>

              <input
                id="attendance_date"
                type="date"
                name="attendance_date"
                value={form.attendance_date}
                onChange={handleChange}
                required
              />
            </div>

            {/* Check In */}
            <div className="form-group">
              <label htmlFor="check_in">
                Check In
              </label>

              <input
                id="check_in"
                type="time"
                name="check_in"
                value={form.check_in}
                onChange={handleChange}
                disabled={
                  form.status === "Absent" ||
                  form.status === "On Leave"
                }
              />
            </div>

            {/* Check Out */}
            <div className="form-group">
              <label htmlFor="check_out">
                Check Out
              </label>

              <input
                id="check_out"
                type="time"
                name="check_out"
                value={form.check_out}
                onChange={handleChange}
                disabled={
                  form.status === "Absent" ||
                  form.status === "On Leave"
                }
              />
            </div>

            {/* Attendance Status */}
            <div className="form-group">
              <label htmlFor="status">
                Attendance Status *
              </label>

              <select
                id="status"
                name="status"
                value={form.status}
                onChange={handleChange}
                required
              >
                <option value="Present">Present</option>

                <option value="Absent">Absent</option>

                <option value="Half Day">Half Day</option>

                <option value="On Leave">On Leave</option>
              </select>
            </div>

            {/* Remarks */}
            <div className="form-group">
              <label htmlFor="remarks">
                Remarks
              </label>

              <input
                id="remarks"
                type="text"
                name="remarks"
                placeholder="Enter remarks"
                value={form.remarks}
                onChange={handleChange}
              />
            </div>

          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="primary-button"
            disabled={loading || employees.length === 0}
          >
            {loading ? "Saving..." : "Save Attendance"}
          </button>

          {employees.length === 0 && (
            <p className="empty-row">
              Please add an employee before recording attendance.
            </p>
          )}

        </form>
      </section>

      {/* Attendance History */}
      <section className="panel attendance-table-panel">

        <div className="panel-heading">
          <div>
            <h2>
              Attendance Records ({attendance.length})
            </h2>

            <p>Employee attendance history.</p>
          </div>
        </div>

        <div className="table-responsive">

          <table className="attendance-table">

            <thead>
              <tr>
                <th>Employee Code</th>
                <th>Employee Name</th>
                <th>Date</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>

            <tbody>

              {attendance.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-row">
                    No attendance records found.
                  </td>
                </tr>
              ) : (
                attendance.map((record) => (
                  <tr key={record.id}>

                    <td>{record.employee_code}</td>

                    <td>{record.employee_name}</td>

                    <td>{record.attendance_date}</td>

                    <td>{record.check_in || "-"}</td>

                    <td>{record.check_out || "-"}</td>

                    <td>
                      <span
                        className={`attendance-status ${record.status
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {record.status}
                      </span>
                    </td>

                    <td>{record.remarks || "-"}</td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="attendance-footer">
          <span>
            Present: {presentCount}
          </span>

          <span>
            Absent: {absentCount}
          </span>

          <span>
            Half Day: {halfDayCount}
          </span>

          <span>
            On Leave: {leaveCount}
          </span>
        </div>

      </section>

    </div>
  );
}
