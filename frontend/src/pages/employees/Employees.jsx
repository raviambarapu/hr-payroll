
import { useEffect, useState } from "react";

const API_URL = "http://127.0.0.1:8000/api";

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Store frontend-hidden employee IDs in browser storage
  const [hiddenEmployeeIds, setHiddenEmployeeIds] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("payflow_hidden_employees") || "[]"
      );
    } catch {
      return [];
    }
  });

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

  // Delete employee from frontend only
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

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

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

  // Hide employees selected for frontend deletion
  const visibleEmployees = employees.filter(
    (employee) => !hiddenEmployeeIds.includes(employee.id)
  );

  const filteredEmployees = visibleEmployees.filter((employee) => {
    const searchText = search.toLowerCase();

    return (
      employee.first_name?.toLowerCase().includes(searchText) ||
      employee.last_name?.toLowerCase().includes(searchText) ||
      employee.employee_code?.toLowerCase().includes(searchText) ||
      employee.email?.toLowerCase().includes(searchText)
    );
  });

  const inputStyle = {
    width: "100%",
    padding: "11px",
    border: "1px solid #dce1ea",
    borderRadius: "7px",
    fontSize: "14px",
    boxSizing: "border-box"
  };

  const labelStyle = {
    display: "block",
    marginBottom: "7px",
    fontSize: "13px",
    fontWeight: "600",
    color: "#344054"
  };

  return (
    <div style={{ padding: "32px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "15px"
        }}
      >
        <div>
          <span className="eyebrow">WORKFORCE</span>
          <h1>Employees</h1>
          <p>Employee directory and employment records.</p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            background: "#315cf5",
            color: "white",
            border: "none",
            padding: "12px 20px",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: "600"
          }}
        >
          {showForm ? "Close Form" : "+ Add Employee"}
        </button>
      </div>

      {error && (
        <div
          style={{
            background: "#fee2e2",
            color: "#991b1b",
            padding: "12px",
            marginTop: "20px",
            borderRadius: "8px"
          }}
        >
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          style={{
            background: "white",
            padding: "24px",
            borderRadius: "12px",
            marginTop: "25px",
            boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
          }}
        >
          <h2>Add New Employee</h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "18px",
              marginTop: "20px"
            }}
          >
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
                  <option key={department.id} value={department.id}>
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
            style={{
              marginTop: "22px",
              padding: "12px 24px",
              background: "#315cf5",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer"
            }}
          >
            Save Employee
          </button>
        </form>
      )}

      <div
        style={{
          background: "white",
          padding: "20px",
          borderRadius: "12px",
          marginTop: "25px"
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: "15px",
            flexWrap: "wrap",
            marginBottom: "20px"
          }}
        >
          <h2>Employee Directory ({visibleEmployees.length})</h2>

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
          <p>No employees found. Click Add Employee to create your first record.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left"
              }}
            >
              <thead>
                <tr style={{ background: "#f5f7fb" }}>
                  {[
                    "Employee Code",
                    "Employee Name",
                    "Email",
                    "Designation",
                    "Department ID",
                    "Status",
                    "Action"
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: "14px",
                        fontSize: "13px",
                        color: "#667085",
                        borderBottom: "1px solid #eaecf0"
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id}>
                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {employee.employee_code}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {employee.first_name} {employee.last_name}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {employee.email}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {employee.designation || "-"}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {employee.department_id ?? "-"}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      {employee.employment_status}
                    </td>

                    <td style={{ padding: "14px", borderBottom: "1px solid #eee" }}>
                      <button
                        onClick={() => handleDeleteEmployee(employee.id)}
                        style={{
                          background: "#fee2e2",
                          color: "#b42318",
                          border: "none",
                          borderRadius: "6px",
                          padding: "8px 12px",
                          cursor: "pointer",
                          fontWeight: "600"
                        }}
                      >
                        Delete
                      </button>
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
