
import { useEffect, useState } from "react";
import "./Departments.css";

const API_URL = import.meta.env.PROD ? "/api" : "http://127.0.0.1:8000/api";

// Standard departments in an organization
const defaultDepartments = [
  {
    department_name: "Human Resources",
    description: "Recruitment, employee relations and HR management"
  },
  {
    department_name: "Finance & Accounting",
    description: "Accounting, budgeting, financial reporting and payroll"
  },
  {
    department_name: "Software Engineering",
    description: "Software development, programming and application maintenance"
  },
  {
    department_name: "Quality Assurance",
    description: "Software testing, quality checks and bug tracking"
  },
  {
    department_name: "IT Operations",
    description: "IT infrastructure, networks and technical support"
  },
  {
    department_name: "Data Analytics",
    description: "Data analysis, reporting and business intelligence"
  },
  {
    department_name: "Product Management",
    description: "Product planning, requirements and delivery"
  },
  {
    department_name: "Sales",
    description: "Customer acquisition, sales and business development"
  },
  {
    department_name: "Marketing",
    description: "Digital marketing, advertising and brand promotion"
  },
  {
    department_name: "Customer Support",
    description: "Customer service, queries and issue resolution"
  },
  {
    department_name: "Administration",
    description: "Office administration and facility management"
  },
  {
    department_name: "Business Operations",
    description: "Daily business operations and process management"
  }
];

// Sort departments by ID in ascending order
function sortDepartmentsById(departmentList) {
  return [...departmentList].sort(
    (a, b) => Number(a.id) - Number(b.id)
  );
}

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addingAll, setAddingAll] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    department_name: "",
    description: ""
  });

  // Load departments from PostgreSQL through FastAPI
  async function loadDepartments() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/departments`);

      if (!response.ok) {
        throw new Error(
          "Unable to load departments. Check your backend."
        );
      }

      const data = await response.json();

      // Sort department records by ID
      const departmentList = Array.isArray(data)
        ? data
        : data.items || [];

      setDepartments(sortDepartmentsById(departmentList));

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDepartments();
  }, []);

  // Handle form inputs
  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  // Add one department
  async function createDepartment(department) {
    const existing = departments.some(
      (item) =>
        item.department_name?.toLowerCase() ===
        department.department_name.toLowerCase()
    );

    if (existing) {
      return false;
    }

    const response = await fetch(`${API_URL}/departments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(department)
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));

      throw new Error(
        data.detail || `Could not add ${department.department_name}`
      );
    }

    return true;
  }

  // Save custom department
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const departmentName = form.department_name.trim();

    if (!departmentName) {
      setError("Please enter a department name.");
      return;
    }

    setSaving(true);

    try {
      const added = await createDepartment({
        department_name: departmentName,
        description: form.description.trim() || null
      });

      if (!added) {
        setError("This department already exists.");
        return;
      }

      setForm({
        department_name: "",
        description: ""
      });

      setShowForm(false);
      setSuccess("Department added successfully.");

      await loadDepartments();

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Add all standard departments
  async function handleAddAll() {
    setError("");
    setSuccess("");
    setAddingAll(true);

    try {
      // Refresh first so existing records are checked
      const response = await fetch(`${API_URL}/departments`);

      if (!response.ok) {
        throw new Error(
          "Unable to check existing departments."
        );
      }

      const data = await response.json();

      const existingDepartments = Array.isArray(data)
        ? data
        : data.items || [];

      const existingNames = new Set(
        existingDepartments.map((item) =>
          item.department_name.toLowerCase()
        )
      );

      let addedCount = 0;

      for (const department of defaultDepartments) {
        if (
          existingNames.has(
            department.department_name.toLowerCase()
          )
        ) {
          continue;
        }

        await createDepartment(department);

        addedCount++;

        existingNames.add(
          department.department_name.toLowerCase()
        );
      }

      await loadDepartments();

      setSuccess(
        addedCount === 0
          ? "All standard departments already exist."
          : `${addedCount} standard departments added successfully.`
      );

    } catch (err) {
      setError(err.message);
      await loadDepartments();
    } finally {
      setAddingAll(false);
    }
  }

  // Search departments and maintain ID ascending order
  const filteredDepartments = sortDepartmentsById(
    departments.filter((department) =>
      department.department_name
        ?.toLowerCase()
        .includes(search.toLowerCase())
    )
  );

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

  const buttonStyle = {
    background: "#315cf5",
    color: "white",
    border: "none",
    padding: "12px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600"
  };

  return (

  <div className="departments-page" style={{ padding: "32px" }}>

      {/* Page heading */}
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
          <span className="eyebrow">ORGANIZATION</span>
          <h1>Departments</h1>
          <p>Manage company departments and designations.</p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          style={buttonStyle}
        >
          {showForm ? "Close Form" : "+ Add Department"}
        </button>
      </div>

      {/* Error message */}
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

      {/* Success message */}
      {success && (
        <div
          style={{
            background: "#dcfce7",
            color: "#166534",
            padding: "12px",
            marginTop: "20px",
            borderRadius: "8px"
          }}
        >
          {success}
        </div>
      )}

      {/* Standard department setup */}
      <section
        style={{
          background: "white",
          padding: "22px",
          borderRadius: "12px",
          marginTop: "25px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.05)"
        }}
      >
        <h2>Standard Organization Departments</h2>

        <p style={{ color: "#667085", fontSize: "14px" }}>
          Add the recommended departments commonly used in an organization.
          Existing departments will be skipped.
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
            marginTop: "18px"
          }}
        >
          {defaultDepartments.map((department) => {
            const exists = departments.some(
              (item) =>
                item.department_name?.toLowerCase() ===
                department.department_name.toLowerCase()
            );

            return (
              <span
                key={department.department_name}
                style={{
                  padding: "8px 12px",
                  borderRadius: "7px",
                  background: exists ? "#dcfce7" : "#f1f4fa",
                  color: exists ? "#166534" : "#344054",
                  fontSize: "13px"
                }}
              >
                {exists ? "✓ " : ""}
                {department.department_name}
              </span>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleAddAll}
          disabled={addingAll || loading}
          style={{
            ...buttonStyle,
            marginTop: "20px",
            opacity: addingAll || loading ? 0.6 : 1
          }}
        >
          {addingAll
            ? "Adding Departments..."
            : "Add All Standard Departments"}
        </button>
      </section>

      {/* Custom department form */}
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
          <h2>Add New Department</h2>

          <div style={{ marginTop: "20px" }}>
            <label style={labelStyle}>
              Department Name
            </label>

            <input
              style={inputStyle}
              name="department_name"
              value={form.department_name}
              onChange={handleChange}
              placeholder="Example: Software Engineering"
              required
            />
          </div>

          <div style={{ marginTop: "18px" }}>
            <label style={labelStyle}>
              Description
            </label>

            <textarea
              style={{
                ...inputStyle,
                minHeight: "100px",
                resize: "vertical"
              }}
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe the department's responsibilities"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{
              ...buttonStyle,
              marginTop: "20px",
              opacity: saving ? 0.6 : 1
            }}
          >
            {saving ? "Saving..." : "Save Department"}
          </button>
        </form>
      )}

      {/* Department directory */}
      <section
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
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "20px"
          }}
        >
          <h2>
            Department Directory ({departments.length})
          </h2>

          <input
            style={{
              ...inputStyle,
              maxWidth: "300px"
            }}
            placeholder="Search departments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p>Loading departments...</p>
        ) : filteredDepartments.length === 0 ? (
          <p>No departments found. Add your first department.</p>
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
                  <th style={{ padding: "14px" }}>ID</th>
                  <th style={{ padding: "14px" }}>Department Name</th>
                  <th style={{ padding: "14px" }}>Description</th>
                </tr>
              </thead>

              <tbody>
                {filteredDepartments.map((department) => (
                  <tr key={department.id}>
                    <td
                      style={{
                        padding: "14px",
                        borderBottom: "1px solid #eee"
                      }}
                    >
                      {department.id}
                    </td>

                    <td
                      style={{
                        padding: "14px",
                        borderBottom: "1px solid #eee"
                      }}
                    >
                      {department.department_name}
                    </td>

                    <td
                      style={{
                        padding: "14px",
                        borderBottom: "1px solid #eee"
                      }}
                    >
                      {department.description || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  );
}
