
import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Clock,
  Hourglass,
  CheckCircle,
  Plus,
  Search,
  RefreshCw,
  CalendarDays,
  Table2,
  Pencil,
  Trash2,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import "./Timesheet.css";

const API_URL = import.meta.env.PROD ? "/api" : "http://127.0.0.1:8000/api";

const STORAGE_KEY = "payflow_timesheets";

const emptyForm = {
  employeeId: "",
  date: new Date().toISOString().split("T")[0],
  checkIn: "09:00",
  checkOut: "18:00",
  breakHours: "1",
  status: "Pending",
  notes: "",
};

function calculateHours(checkIn, checkOut, breakHours) {
  if (!checkIn || !checkOut) return 0;

  const [inHour, inMinute] = checkIn.split(":").map(Number);
  const [outHour, outMinute] = checkOut.split(":").map(Number);

  let start = inHour * 60 + inMinute;
  let end = outHour * 60 + outMinute;

  // Supports overnight shifts
  if (end < start) end += 24 * 60;

  const breakMinutes = Number(breakHours || 0) * 60;
  const total = Math.max(0, end - start - breakMinutes);

  return Number((total / 60).toFixed(2));
}

function formatTime(time) {
  if (!time) return "-";

  const [hour, minute] = time.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;

  return `${String(formattedHour).padStart(2, "0")}:${String(
    minute
  ).padStart(2, "0")} ${period}`;
}

function formatDate(date) {
  if (!date) return "-";

  const [year, month, day] = date.split("-");
  return `${year}-${month}-${day}`;
}

function readTimesheets() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export default function Timesheet() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [timesheets, setTimesheets] = useState(readTimesheets);

  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [employeeError, setEmployeeError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewRecord, setViewRecord] = useState(null);

  const [form, setForm] = useState({ ...emptyForm });

  const [activeTab, setActiveTab] = useState("register");
  const [search, setSearch] = useState("");

  const [departmentFilter, setDepartmentFilter] = useState("All Departments");
  const [employeeFilter, setEmployeeFilter] = useState("All Employees");
  const [statusFilter, setStatusFilter] = useState("All Status");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [appliedFilters, setAppliedFilters] = useState({
    department: "All Departments",
    employee: "All Employees",
    status: "All Status",
    startDate: "",
    endDate: "",
  });

  const [page, setPage] = useState(1);
  const pageSize = 5;

  // Load employees and departments from existing APIs
  useEffect(() => {
    async function loadEmployeeData() {
      try {
        const [employeeResponse, departmentResponse] =
          await Promise.all([
            fetch(`${API_URL}/employees`),
            fetch(`${API_URL}/departments`),
          ]);

        if (!employeeResponse.ok) {
          throw new Error("Unable to load employees.");
        }

        if (!departmentResponse.ok) {
          throw new Error("Unable to load departments.");
        }

        const employeeData = await employeeResponse.json();
        const departmentData = await departmentResponse.json();

        setEmployees(Array.isArray(employeeData) ? employeeData : []);
        setDepartments(
          Array.isArray(departmentData) ? departmentData : []
        );
      } catch (error) {
        setEmployeeError(
          "Unable to load employee details. Please check your backend."
        );
        console.error(error);
      } finally {
        setLoadingEmployees(false);
      }
    }

    loadEmployeeData();
  }, []);

  // Save timesheets in local storage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(timesheets));
  }, [timesheets]);

  const departmentMap = useMemo(() => {
    const map = {};

    departments.forEach((department) => {
      map[department.id] = department.department_name;
    });

    return map;
  }, [departments]);

  function getEmployee(employeeId) {
    return employees.find(
      (employee) => String(employee.id) === String(employeeId)
    );
  }

  function getEmployeeName(employee) {
    if (!employee) return "-";

    return `${employee.first_name || ""} ${
      employee.last_name || ""
    }`.trim();
  }

  function getDepartmentName(employee) {
    if (!employee) return "-";

    return (
      departmentMap[employee.department_id] ||
      employee.department_name ||
      "-"
    );
  }

  const summary = useMemo(() => {
    return {
      employees: employees.length,

      hours: timesheets.reduce(
        (sum, item) => sum + Number(item.totalHours || 0),
        0
      ),

      pending: timesheets.filter(
        (item) => item.status === "Pending"
      ).length,

      approved: timesheets.filter(
        (item) => item.status === "Approved"
      ).length,
    };
  }, [employees, timesheets]);

  // Apply filters
  const filteredTimesheets = useMemo(() => {
    return timesheets.filter((item) => {
      const employee = getEmployee(item.employeeId);
      const employeeName = getEmployeeName(employee);
      const department = getDepartmentName(employee);

      const matchesSearch =
        `${item.id} ${item.employeeId} ${employeeName} ${department}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesDepartment =
        appliedFilters.department === "All Departments" ||
        department === appliedFilters.department;

      const matchesEmployee =
        appliedFilters.employee === "All Employees" ||
        String(item.employeeId) === appliedFilters.employee;

      const matchesStatus =
        appliedFilters.status === "All Status" ||
        item.status === appliedFilters.status;

      const matchesStartDate =
        !appliedFilters.startDate ||
        item.date >= appliedFilters.startDate;

      const matchesEndDate =
        !appliedFilters.endDate ||
        item.date <= appliedFilters.endDate;

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesEmployee &&
        matchesStatus &&
        matchesStartDate &&
        matchesEndDate
      );
    });
  }, [
    timesheets,
    employees,
    departmentMap,
    search,
    appliedFilters,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTimesheets.length / pageSize)
  );

  const paginatedTimesheets = filteredTimesheets.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  function applyFilters() {
    setAppliedFilters({
      department: departmentFilter,
      employee: employeeFilter,
      status: statusFilter,
      startDate,
      endDate,
    });

    setPage(1);
  }

  function resetFilters() {
    setDepartmentFilter("All Departments");
    setEmployeeFilter("All Employees");
    setStatusFilter("All Status");
    setStartDate("");
    setEndDate("");

    setAppliedFilters({
      department: "All Departments",
      employee: "All Employees",
      status: "All Status",
      startDate: "",
      endDate: "",
    });

    setSearch("");
    setPage(1);
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
  }

  function openEditForm(item) {
    setEditingId(item.id);

    setForm({
      employeeId: String(item.employeeId),
      date: item.date,
      checkIn: item.checkIn,
      checkOut: item.checkOut,
      breakHours: String(item.breakHours),
      status: item.status,
      notes: item.notes || "",
    });

    setShowForm(true);
  }

  function saveTimesheet(event) {
    event.preventDefault();

    if (!form.employeeId) {
      alert("Please select an employee.");
      return;
    }

    const employee = getEmployee(form.employeeId);

    if (!employee) {
      alert("Selected employee was not found.");
      return;
    }

    const totalHours = calculateHours(
      form.checkIn,
      form.checkOut,
      form.breakHours
    );

    if (totalHours <= 0) {
      alert("Please enter valid working hours.");
      return;
    }

    const record = {
      id: editingId || `TS${Date.now()}`,
      employeeId: String(form.employeeId),
      date: form.date,
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      breakHours: Number(form.breakHours || 0),
      totalHours,
      status: form.status,
      notes: form.notes,
    };

    if (editingId) {
      setTimesheets((previous) =>
        previous.map((item) =>
          item.id === editingId ? record : item
        )
      );
    } else {
      setTimesheets((previous) => [record, ...previous]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }

  function deleteTimesheet(item) {
    if (!window.confirm("Are you sure you want to delete this timesheet?")) {
      return;
    }

    setTimesheets((previous) =>
      previous.filter((record) => record.id !== item.id)
    );
  }

  function updateStatus(item, status) {
    setTimesheets((previous) =>
      previous.map((record) =>
        record.id === item.id
          ? { ...record, status }
          : record
      )
    );
  }

  function getStatusClass(status) {
    return status.toLowerCase();
  }

  const weeklyHours = useMemo(() => {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

    return days.map((day, index) => {
      const date = new Date();
      const mondayOffset = (date.getDay() + 6) % 7;
      date.setDate(date.getDate() - mondayOffset + index);

      const dateString = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      const hours = timesheets
        .filter((item) => item.date === dateString)
        .reduce((sum, item) => sum + Number(item.totalHours || 0), 0);

      return { day, date: dateString, hours };
    });
  }, [timesheets]);

  return (
    <div className="timesheet-page">

      {/* Heading */}
      <div className="timesheet-heading">
        <div>
          <h1>Timesheet Management</h1>
          <p>Record, review and manage employee working hours</p>
        </div>

        <button
          className="timesheet-add-btn"
          onClick={openAddForm}
        >
          <Plus size={19} />
          Add Timesheet
        </button>
      </div>

      {/* Summary Cards */}
      <div className="timesheet-summary-grid">
        <SummaryCard
          title="Total Employees"
          value={summary.employees}
          icon={<Users />}
          color="purple"
        />

        <SummaryCard
          title="Total Working Hours"
          value={`${summary.hours.toFixed(2)} hrs`}
          icon={<Clock />}
          color="blue"
        />

        <SummaryCard
          title="Pending Approvals"
          value={summary.pending}
          icon={<Hourglass />}
          color="orange"
        />

        <SummaryCard
          title="Approved Timesheets"
          value={summary.approved}
          icon={<CheckCircle />}
          color="green"
        />
      </div>

      {/* Filters */}
      <div className="timesheet-filter-card">
        <div className="timesheet-filter-field">
          <label>Department</label>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
          >
            <option>All Departments</option>

            {departments.map((department) => (
              <option
                key={department.id}
                value={department.department_name}
              >
                {department.department_name}
              </option>
            ))}
          </select>
        </div>

        <div className="timesheet-filter-field">
          <label>Employee</label>

          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
          >
            <option>All Employees</option>

            {employees.map((employee) => (
              <option key={employee.id} value={String(employee.id)}>
                {getEmployeeName(employee)}
              </option>
            ))}
          </select>
        </div>

        <div className="timesheet-filter-field">
          <label>Date Range</label>

          <div className="timesheet-date-range">
            <CalendarDays size={16} />

            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />

            <span>to</span>

            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <div className="timesheet-filter-field">
          <label>Status</label>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option>All Status</option>
            <option>Pending</option>
            <option>Approved</option>
            <option>Rejected</option>
            <option>Submitted</option>
          </select>
        </div>

        <button
          className="timesheet-search-btn"
          onClick={applyFilters}
        >
          <Search size={17} />
          Search
        </button>

        <button
          className="timesheet-reset-btn"
          onClick={resetFilters}
        >
          <RefreshCw size={16} />
          Reset
        </button>
      </div>

      {/* Register */}
      <div className="timesheet-table-card">

        <div className="timesheet-tabs">
          <button
            className={activeTab === "register" ? "active" : ""}
            onClick={() => setActiveTab("register")}
          >
            <Table2 size={18} />
            Timesheet Register
          </button>

          <button
            className={activeTab === "weekly" ? "active" : ""}
            onClick={() => setActiveTab("weekly")}
          >
            <CalendarDays size={18} />
            Weekly View
          </button>
        </div>

        {activeTab === "register" && (
          <>
            <div className="timesheet-table-heading">
              <h2>Timesheet Register</h2>

              <div className="timesheet-table-search">
                <Search size={16} />

                <input
                  placeholder="Search timesheets..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>

            {employeeError && (
              <div className="timesheet-error">
                {employeeError}
              </div>
            )}

            {loadingEmployees ? (
              <div className="timesheet-empty">
                Loading employee information...
              </div>
            ) : (
              <div className="timesheet-table-scroll">
                <table className="timesheet-table">
                  <thead>
                    <tr>
                      <th>Timesheet ID</th>
                      <th>Employee ID</th>
                      <th>Employee Name</th>
                      <th>Department</th>
                      <th>Date</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Break (hrs)</th>
                      <th>Total Hours</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {paginatedTimesheets.map((item) => {
                      const employee = getEmployee(item.employeeId);

                      return (
                        <tr key={item.id}>
                          <td>{item.id}</td>
                          <td>{employee?.employee_code || item.employeeId}</td>
                          <td className="timesheet-employee-name">
                            {getEmployeeName(employee)}
                          </td>
                          <td>{getDepartmentName(employee)}</td>
                          <td>{formatDate(item.date)}</td>
                          <td>{formatTime(item.checkIn)}</td>
                          <td>{formatTime(item.checkOut)}</td>
                          <td>{Number(item.breakHours).toFixed(2)}</td>
                          <td>{Number(item.totalHours).toFixed(2)}</td>

                          <td>
                            <span
                              className={`timesheet-status ${getStatusClass(item.status)}`}
                            >
                              {item.status}
                            </span>
                          </td>

                          <td>
                            <div className="timesheet-actions">
                              <button
                                title="Edit"
                                onClick={() => openEditForm(item)}
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                title="Delete"
                                onClick={() => deleteTimesheet(item)}
                              >
                                <Trash2 size={16} />
                              </button>

                              <button
                                title="View"
                                onClick={() => setViewRecord(item)}
                              >
                                <Eye size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}

                    {paginatedTimesheets.length === 0 && (
                      <tr>
                        <td colSpan="11" className="timesheet-empty">
                          No timesheets found. Click Add Timesheet to enter
                          employee working hours.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <div className="timesheet-pagination">
              <span>
                Showing{" "}
                {filteredTimesheets.length === 0
                  ? 0
                  : (page - 1) * pageSize + 1}{" "}
                to {Math.min(page * pageSize, filteredTimesheets.length)} of{" "}
                {filteredTimesheets.length} entries
              </span>

              <div className="timesheet-page-buttons">
                <button
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                >
                  <ChevronsLeft size={17} />
                </button>

                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft size={17} />
                </button>

                <span className="timesheet-current-page">
                  {page}
                </span>

                <button
                  onClick={() =>
                    setPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={page === totalPages}
                >
                  <ChevronRight size={17} />
                </button>

                <button
                  onClick={() => setPage(totalPages)}
                  disabled={page === totalPages}
                >
                  <ChevronsRight size={17} />
                </button>
              </div>
            </div>
          </>
        )}

        {/* Weekly View */}
        {activeTab === "weekly" && (
          <div className="timesheet-weekly-view">
            <h2>Weekly Working Hours</h2>
            <p>Current week employee working hours</p>

            <div className="timesheet-week-grid">
              {weeklyHours.map((item) => (
                <div className="timesheet-day-card" key={item.day}>
                  <span>{item.day}</span>
                  <strong>{item.hours.toFixed(2)} hrs</strong>
                  <small>{item.date}</small>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="timesheet-modal-backdrop">
          <form
            className="timesheet-modal"
            onSubmit={saveTimesheet}
          >
            <div className="timesheet-modal-heading">
              <div>
                <h2>
                  {editingId ? "Edit Timesheet" : "Add Timesheet"}
                </h2>
                <p>Enter employee working hours</p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                <X size={20} />
              </button>
            </div>

            <label>Employee *</label>
            <select
              required
              value={form.employeeId}
              onChange={(e) =>
                setForm({ ...form, employeeId: e.target.value })
              }
            >
              <option value="">Select Employee</option>

              {employees.map((employee) => (
                <option key={employee.id} value={String(employee.id)}>
                  {employee.employee_code} - {getEmployeeName(employee)}
                </option>
              ))}
            </select>

            <label>Department</label>
            <input
              readOnly
              value={getDepartmentName(getEmployee(form.employeeId))}
              placeholder="Department will load automatically"
            />

            <label>Working Date *</label>
            <input
              type="date"
              required
              value={form.date}
              onChange={(e) =>
                setForm({ ...form, date: e.target.value })
              }
            />

            <div className="timesheet-form-row">
              <div>
                <label>Check In *</label>
                <input
                  type="time"
                  required
                  value={form.checkIn}
                  onChange={(e) =>
                    setForm({ ...form, checkIn: e.target.value })
                  }
                />
              </div>

              <div>
                <label>Check Out *</label>
                <input
                  type="time"
                  required
                  value={form.checkOut}
                  onChange={(e) =>
                    setForm({ ...form, checkOut: e.target.value })
                  }
                />
              </div>
            </div>

            <label>Break Hours</label>
            <input
              type="number"
              min="0"
              max="24"
              step="0.25"
              value={form.breakHours}
              onChange={(e) =>
                setForm({ ...form, breakHours: e.target.value })
              }
            />

            <div className="timesheet-calculation">
              <span>Calculated Working Hours</span>
              <strong>
                {calculateHours(
                  form.checkIn,
                  form.checkOut,
                  form.breakHours
                ).toFixed(2)}{" "}
                hrs
              </strong>
            </div>

            <label>Status</label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value })
              }
            >
              <option>Pending</option>
              <option>Submitted</option>
              <option>Approved</option>
              <option>Rejected</option>
            </select>

            <label>Notes</label>
            <textarea
              rows="3"
              value={form.notes}
              onChange={(e) =>
                setForm({ ...form, notes: e.target.value })
              }
              placeholder="Enter notes (optional)"
            />

            <div className="timesheet-modal-actions">
              <button
                type="button"
                className="timesheet-cancel-btn"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="timesheet-add-btn"
              >
                {editingId ? "Save Changes" : "Add Timesheet"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Modal */}
      {viewRecord && (
        <div className="timesheet-modal-backdrop">
          <div className="timesheet-modal">
            <div className="timesheet-modal-heading">
              <div>
                <h2>Timesheet Details</h2>
                <p>{viewRecord.id}</p>
              </div>

              <button onClick={() => setViewRecord(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="timesheet-detail-list">
              <p>
                <strong>Employee:</strong>{" "}
                {getEmployeeName(getEmployee(viewRecord.employeeId))}
              </p>

              <p>
                <strong>Employee ID:</strong>{" "}
                {getEmployee(viewRecord.employeeId)?.employee_code ||
                  viewRecord.employeeId}
              </p>

              <p>
                <strong>Department:</strong>{" "}
                {getDepartmentName(getEmployee(viewRecord.employeeId))}
              </p>

              <p>
                <strong>Date:</strong> {formatDate(viewRecord.date)}
              </p>

              <p>
                <strong>Check In:</strong> {formatTime(viewRecord.checkIn)}
              </p>

              <p>
                <strong>Check Out:</strong> {formatTime(viewRecord.checkOut)}
              </p>

              <p>
                <strong>Break:</strong> {viewRecord.breakHours} hours
              </p>

              <p>
                <strong>Total Hours:</strong> {viewRecord.totalHours} hours
              </p>

              <p>
                <strong>Status:</strong> {viewRecord.status}
              </p>

              <p>
                <strong>Notes:</strong> {viewRecord.notes || "-"}
              </p>
            </div>

            {viewRecord.status !== "Approved" && (
              <div className="timesheet-modal-actions">
                <button
                  className="timesheet-reject-btn"
                  onClick={() => {
                    updateStatus(viewRecord, "Rejected");
                    setViewRecord(null);
                  }}
                >
                  Reject
                </button>

                <button
                  className="timesheet-approve-btn"
                  onClick={() => {
                    updateStatus(viewRecord, "Approved");
                    setViewRecord(null);
                  }}
                >
                  Approve
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon, color }) {
  return (
    <div className={`timesheet-summary-card ${color}`}>
      <div className="timesheet-summary-icon">
        {icon}
      </div>

      <div>
        <p>{title}</p>
        <h2>{value}</h2>
      </div>
    </div>
  );
}
