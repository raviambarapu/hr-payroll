
import { useEffect, useState } from "react";
import "./Employees.css";

const API_URL = import.meta.env.PROD ? "/api" : "http://127.0.0.1:8000/api";

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Store frontend-hidden employee IDs
  const [hiddenEmployeeIds, setHiddenEmployeeIds] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("payflow_hidden_employees") || "[]"
      );
    } catch {
      return [];
    }
  });

  // Employee form
  const [form, setForm] = useState({
    employee_code: "",
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    joining_date: "",
    employment_status: "Active",
    department_id: "",
    designation: ""
  });

  // Load employees
  async function loadEmployees() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/employees`);

      if (!response.ok) {
        throw new Error("Unable to load employees");
      }

      const data = await response.json();

      const employeeList = Array.isArray(data)
        ? data
        : data.items || [];

      setEmployees(employeeList);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load departments
  async function loadDepartments() {
    try {
      const response = await fetch(`${API_URL}/departments`);

      if (response.ok) {
        const data = await response.json();

        setDepartments(
          Array.isArray(data) ? data : data.items || []
        );
      }
    } catch (err) {
      console.error("Department loading error:", err);
    }
  }

  useEffect(() => {
    loadEmployees();
    loadDepartments();
  }, []);

  // Change employee status in frontend
  function handleStatusChange(employeeId, newStatus) {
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
  }

  // Hide employee from frontend
  function handleDeleteEmployee(employeeId) {
    const confirmed = window.confirm(
      "Are you sure you want to remove this employee from the frontend?"
    );

    if (!confirmed) return;

    const updatedHiddenIds = [
      ...hiddenEmployeeIds,
      employeeId
    ];

    setHiddenEmployeeIds(updatedHiddenIds);

    localStorage.setItem(
      "payflow_hidden_employees",
      JSON.stringify(updatedHiddenIds)
    );

    setEmployees((previousEmployees) =>
      previousEmployees.filter(
        (employee) => employee.id !== employeeId
      )
    );
  }

  // Handle form inputs
  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  // Create employee
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const payload = {
      ...form,
      phone: form.phone || null,
      joining_date: form.joining_date || null,
      department_id: form.department_id
        ? Number(form.department_id)
        : null
    };

    try {
      const response = await fetch(`${API_URL}/employees`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(
                data.detail || "Could not create employee"
              )
        );
      }

      setForm({
        employee_code: "",
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        joining_date: "",
        employment_status: "Active",
        department_id: "",
        designation: ""
      });

      setShowForm(false);
      await loadEmployees();
    } catch (err) {
      setError(err.message);
    }
  }

  // Hide selected employees
  const visibleEmployees = employees.filter(
    (employee) => !hiddenEmployeeIds.includes(employee.id)
  );

  // Search employees
  const filteredEmployees = visibleEmployees.filter((employee) => {
    const searchText = search.toLowerCase();

    return (
      employee.first_name?.toLowerCase().includes(searchText) ||
      employee.last_name?.toLowerCase().includes(searchText) ||
      employee.employee_code?.toLowerCase().includes(searchText) ||
      employee.email?.toLowerCase().includes(searchText) ||
      employee.designation?.toLowerCase().includes(searchText) ||
      employee.employment_status?.toLowerCase().includes(searchText)
    );
  });

  // Input styles
  const inputStyle = {
    width: "100%",
    padding: "11px",
    border: "1px solid #dce1ea",
    borderRadius: "7px",
    fontSize: "14px",
    boxSizing: "border-box"
  };

  // Label styles
  const labelStyle = {
    display: "block",
    marginBottom: "7px",
    fontSize: "13px",
    fontWeight: "600",
    color: "#344054"
  };

  return (
    <div className="employees-page">

      {/* EMPLOYEE HEADER */}
      <div className="employees-header">
        <div>
          <span className="eyebrow">WORKFORCE</span>
          <h1>Employees</h1>
          <p>Employee directory and employment records.</p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="add-employee-button"
        >
          {showForm ? "Close Form" : "+ Add Employee"}
        </button>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="employee-error">
          {error}
        </div>
      )}

      {/* ADD EMPLOYEE FORM */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="employee-form"
        >
          <h2>Add New Employee</h2>

          <div className="employee-form-grid">
            {[
              ["employee_code", "Employee Code", "EMP001"],
              ["first_name", "First Name", "First name"],
              ["last_name", "Last Name", "Last name"],
              ["email", "Email", "employee@example.com"],
              ["phone", "Phone", "Phone number"],
              ["designation", "Designation", "Job title"]
            ].map(([name, label, placeholder]) => (
              <div key={name}>
                <label style={labelStyle}>{label}</label>

                <input
                  style={inputStyle}
                  name={name}
                  value={form[name]}
                  onChange={handleChange}
                  placeholder={placeholder}
                  type={name === "email" ? "email" : "text"}
                  required={[
                    "employee_code",
                    "first_name",
                    "last_name",
                    "email"
                  ].includes(name)}
                />
              </div>
            ))}

            <div>
              <label style={labelStyle}>Joining Date</label>

              <input
                style={inputStyle}
                type="date"
                name="joining_date"
                value={form.joining_date}
                onChange={handleChange}
              />
            </div>

            <div>
              <label style={labelStyle}>Department</label>

              <select
                style={inputStyle}
                name="department_id"
                value={form.department_id}
                onChange={handleChange}
              >
                <option value="">Select Department</option>

                {departments.map((department) => (
                  <option
                    key={department.id}
                    value={department.id}
                  >
                    {department.department_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={labelStyle}>Employment Status</label>

              <select
                style={inputStyle}
                name="employment_status"
                value={form.employment_status}
                onChange={handleChange}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="save-employee-button"
          >
            Save Employee
          </button>
        </form>
      )}

      {/* EMPLOYEE DIRECTORY */}
      <div className="employee-directory">

        <div className="employee-directory-header">
          <h2>
            Employee Directory ({visibleEmployees.length})
          </h2>

          <input
            style={{
              ...inputStyle,
              maxWidth: "300px"
            }}
            placeholder="Search employees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p>Loading employees...</p>
        ) : filteredEmployees.length === 0 ? (
          <p>
            No employees found. Click Add Employee to create your first record.
          </p>
        ) : (
          <div className="employee-table-container">
            <table className="employee-table">

              <thead>
                <tr>
                  {[
                    "Employee Code",
                    "Employee Name",
                    "Email",
                    "Designation",
                    "Department ID",
                    "Status",
                    "Action"
                  ].map((heading) => (
                    <th key={heading}>{heading}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredEmployees.map((employee) => {
                  const status = employee.employment_status || "Active";

                  return (
                    <tr key={employee.id}>
                      <td>{employee.employee_code}</td>

                      <td>
                        {employee.first_name} {employee.last_name}
                      </td>

                      <td>{employee.email}</td>

                      <td>{employee.designation || "-"}</td>

                      <td>{employee.department_id ?? "-"}</td>

                      {/* STATUS DROPDOWN */}
                      <td>
                        <select
                          className={`employee-status-select ${
                            status === "Active"
                              ? "status-active"
                              : status === "Inactive"
                              ? "status-inactive"
                              : "status-other"
                          }`}
                          value={status}
                          onChange={(e) =>
                            handleStatusChange(
                              employee.id,
                              e.target.value
                            )
                          }
                          aria-label={`Status for ${employee.first_name} ${employee.last_name}`}
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                          <option value="On Leave">On Leave</option>
                        </select>
                      </td>

                      {/* DELETE BUTTON */}
                      <td>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteEmployee(employee.id)
                          }
                          className="delete-employee-button"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

            </table>
          </div>
        )}
      </div>
    </div>
  );
}
