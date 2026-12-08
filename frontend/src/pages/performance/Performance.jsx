
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  TrendingUp,
  Users,
  Award,
  ClipboardCheck,
  Star,
  ChevronDown,
  Eye,
} from "lucide-react";

import "./Performance.css";

const API_URL = import.meta.env.PROD ? "/api" : "http://127.0.0.1:8000/api";

const getRating = (score) => {
  if (score === null || score === "") return "Not Reviewed";
  if (score >= 90) return "Excellent";
  if (score >= 80) return "Very Good";
  if (score >= 70) return "Good";
  return "Needs Improvement";
};

function Performance() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [reviews, setReviews] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [reviewForm, setReviewForm] = useState({
    score: "",
    status: "Pending",
  });

  // Load saved performance reviews
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("payflow_performance_reviews") || "{}"
      );
      setReviews(saved);
    } catch {
      setReviews({});
    }
  }, []);

  // Load actual employees and departments
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError("");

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

        const employeeList = Array.isArray(employeeData)
          ? employeeData
          : employeeData.items || [];

        const departmentList = Array.isArray(departmentData)
          ? departmentData
          : departmentData.items || [];

        setEmployees(employeeList);
        setDepartments(departmentList);
      } catch (err) {
        setError(err.message || "Unable to load performance data.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // Hide employees hidden on the Employees page
  const visibleEmployees = useMemo(() => {
    let hiddenIds = [];

    try {
      hiddenIds = JSON.parse(
        localStorage.getItem("payflow_hidden_employees") || "[]"
      );
    } catch {
      hiddenIds = [];
    }

    return employees.filter(
      (employee) => !hiddenIds.includes(employee.id)
    );
  }, [employees]);

  // Get department name using department ID
  const getDepartmentName = (departmentId) => {
    const department = departments.find(
      (item) => Number(item.id) === Number(departmentId)
    );

    return department?.department_name || "Not Assigned";
  };

  // Prepare employee records with review information
  const performanceEmployees = useMemo(() => {
    return visibleEmployees.map((employee) => {
      const review = reviews[employee.id] || {};

      const fullName = [
        employee.first_name,
        employee.last_name,
      ]
        .filter(Boolean)
        .join(" ");

      const score =
        review.score !== undefined ? review.score : null;

      return {
        ...employee,
        name: fullName || employee.employee_code || "Employee",
        department: getDepartmentName(employee.department_id),
        score,
        rating: getRating(score),
        status: review.status || "Pending",
      };
    });
  }, [visibleEmployees, departments, reviews]);

  // Department filter options
  const departmentOptions = [
    "All",
    ...departments.map((department) => department.department_name),
  ];

  // Search and filter employees
  const filteredEmployees = useMemo(() => {
    return performanceEmployees.filter((employee) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        employee.name.toLowerCase().includes(search) ||
        (employee.employee_code || "").toLowerCase().includes(search) ||
        (employee.email || "").toLowerCase().includes(search) ||
        (employee.designation || "").toLowerCase().includes(search);

      const matchesDepartment =
        selectedDepartment === "All" ||
        employee.department === selectedDepartment;

      const matchesStatus =
        selectedStatus === "All" ||
        employee.status === selectedStatus;

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesStatus
      );
    });
  }, [
    performanceEmployees,
    searchTerm,
    selectedDepartment,
    selectedStatus,
  ]);

  // Summary calculations
  const reviewedEmployees = performanceEmployees.filter(
    (employee) => employee.score !== null
  );

  const averageScore = reviewedEmployees.length
    ? Math.round(
        reviewedEmployees.reduce(
          (total, employee) => total + Number(employee.score),
          0
        ) / reviewedEmployees.length
      )
    : 0;

  const completedReviews = performanceEmployees.filter(
    (employee) => employee.status === "Completed"
  ).length;

  const excellentCount = performanceEmployees.filter(
    (employee) => employee.rating === "Excellent"
  ).length;

  const totalEmployees = performanceEmployees.length;

  const progressPercentage = totalEmployees
    ? Math.round((completedReviews / totalEmployees) * 100)
    : 0;

  // Rating styles
  const getRatingClass = (rating) => {
    if (rating === "Excellent") return "excellent";
    if (rating === "Very Good") return "very-good";
    if (rating === "Good") return "good";
    if (rating === "Needs Improvement") return "improvement";
    return "pending";
  };

  // Status styles
  const getStatusClass = (status) => {
    if (status === "Completed") return "completed";
    if (status === "In Progress") return "in-progress";
    return "pending";
  };

  // Open review modal
  const openReview = (employee) => {
    setSelectedEmployee(employee);

    setReviewForm({
      score:
        employee.score !== null
          ? String(employee.score)
          : "",
      status: employee.status,
    });
  };

  // Save performance review
  const saveReview = (event) => {
    event.preventDefault();

    if (
      reviewForm.score === "" ||
      Number(reviewForm.score) < 0 ||
      Number(reviewForm.score) > 100
    ) {
      alert("Please enter a score between 0 and 100.");
      return;
    }

    const updatedReviews = {
      ...reviews,
      [selectedEmployee.id]: {
        score: Number(reviewForm.score),
        status: reviewForm.status,
      },
    };

    setReviews(updatedReviews);

    localStorage.setItem(
      "payflow_performance_reviews",
      JSON.stringify(updatedReviews)
    );

    setSelectedEmployee(null);
  };

  return (
    <div className="performance-page">

      {/* PAGE HEADER */}
      <div className="performance-header">
        <div>
          <span className="performance-eyebrow">
            PEOPLE MANAGEMENT
          </span>

          <h1>Performance Management</h1>

          <p>
            Track employee performance, goals, ratings and review progress.
          </p>
        </div>

        <div className="performance-cycle">
          <span>Review Cycle</span>
          <strong>Annual Review 2026</strong>
        </div>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="employee-error">
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="performance-stats">

        <div className="performance-stat-card">
          <div className="performance-stat-icon purple">
            <Users size={23} />
          </div>

          <div>
            <span>Total Employees</span>
            <h2>{loading ? "..." : totalEmployees}</h2>
            <small>Employees in your directory</small>
          </div>
        </div>

        <div className="performance-stat-card">
          <div className="performance-stat-icon blue">
            <TrendingUp size={23} />
          </div>

          <div>
            <span>Average Performance</span>
            <h2>
              {reviewedEmployees.length
                ? `${averageScore}%`
                : "—"}
            </h2>
            <small>Based on reviewed employees</small>
          </div>
        </div>

        <div className="performance-stat-card">
          <div className="performance-stat-icon green">
            <ClipboardCheck size={23} />
          </div>

          <div>
            <span>Completed Reviews</span>
            <h2>{completedReviews}</h2>
            <small>Out of {totalEmployees} employees</small>
          </div>
        </div>

        <div className="performance-stat-card">
          <div className="performance-stat-icon orange">
            <Award size={23} />
          </div>

          <div>
            <span>Excellent Performers</span>
            <h2>{excellentCount}</h2>
            <small>Employees rated excellent</small>
          </div>
        </div>

      </div>

      {/* REVIEW PROGRESS */}
      <div className="performance-progress-card">

        <div className="performance-progress-heading">
          <div>
            <h2>Review Cycle Progress</h2>
            <p>Employee performance review status</p>
          </div>

          <strong>{progressPercentage}%</strong>
        </div>

        <div className="performance-progress-track">
          <div
            className="performance-progress-fill"
            style={{
              width: `${progressPercentage}%`,
            }}
          />
        </div>

        <div className="performance-progress-footer">
          <span>{completedReviews} Completed</span>
          <span>
            {totalEmployees - completedReviews} Remaining
          </span>
        </div>

      </div>

      {/* EMPLOYEE PERFORMANCE */}
      <div className="performance-table-card">

        <div className="performance-table-header">
          <div>
            <h2>Employee Performance</h2>
            <p>
              Performance records from your employee directory.
            </p>
          </div>
        </div>

        {/* FILTERS */}
        <div className="performance-filters">

          <div className="performance-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search employee ID, name or designation..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
            />
          </div>

          <div className="performance-select">
            <select
              value={selectedDepartment}
              onChange={(event) =>
                setSelectedDepartment(event.target.value)
              }
            >
              {departmentOptions.map((department) => (
                <option key={department} value={department}>
                  {department === "All"
                    ? "All Departments"
                    : department}
                </option>
              ))}
            </select>

            <ChevronDown size={16} />
          </div>

          <div className="performance-select">
            <select
              value={selectedStatus}
              onChange={(event) =>
                setSelectedStatus(event.target.value)
              }
            >
              <option value="All">All Statuses</option>
              <option value="Completed">Completed</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending">Pending</option>
            </select>

            <ChevronDown size={16} />
          </div>

        </div>

        {/* EMPLOYEE TABLE */}
        <div className="performance-table-wrapper">

          <table className="performance-table">

            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Employee</th>
                <th>Department</th>
                <th>Performance Score</th>
                <th>Rating</th>
                <th>Review Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="7" className="performance-empty">
                    Loading employees...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="7" className="performance-empty">
                    No employees found.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((employee) => (
                  <tr key={employee.id}>

                    <td>
                      {employee.employee_code || "-"}
                    </td>

                    <td>
                      <div className="performance-employee">
                        <div className="performance-avatar">
                          {employee.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <strong>{employee.name}</strong>
                          <span>
                            {employee.designation || "-"}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>{employee.department}</td>

                    <td>
                      {employee.score !== null ? (
                        <div className="performance-score">
                          <strong>{employee.score}%</strong>

                          <div className="score-track">
                            <div
                              className="score-fill"
                              style={{
                                width: `${employee.score}%`,
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span>Not entered</span>
                      )}
                    </td>

                    <td>
                      <span
                        className={`performance-rating ${getRatingClass(
                          employee.rating
                        )}`}
                      >
                        <Star size={13} />
                        {employee.rating}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`performance-status ${getStatusClass(
                          employee.status
                        )}`}
                      >
                        {employee.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="performance-view-button"
                        onClick={() => openReview(employee)}
                      >
                        <Eye size={16} />
                        Review
                      </button>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="performance-table-footer">
          Showing {filteredEmployees.length} of {totalEmployees} employees
        </div>

      </div>

      {/* PERFORMANCE REVIEW MODAL */}
      {selectedEmployee && (
        <div
          className="performance-modal-overlay"
          onClick={() => setSelectedEmployee(null)}
        >
          <div
            className="performance-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="performance-modal-header">
              <div>
                <h2>Performance Review</h2>
                <p>Enter employee performance details.</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            <div className="performance-modal-body">

              <h3>{selectedEmployee.name}</h3>

              <p>{selectedEmployee.designation || "-"}</p>

              <div className="performance-detail-row">
                <span>Employee ID</span>
                <strong>
                  {selectedEmployee.employee_code || "-"}
                </strong>
              </div>

              <div className="performance-detail-row">
                <span>Department</span>
                <strong>{selectedEmployee.department}</strong>
              </div>

              <form onSubmit={saveReview}>

                <div className="performance-detail-row">
                  <label htmlFor="performance-score">
                    Performance Score (%)
                  </label>

                  <input
                    id="performance-score"
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={reviewForm.score}
                    onChange={(event) =>
                      setReviewForm({
                        ...reviewForm,
                        score: event.target.value,
                      })
                    }
                  />
                </div>

                <div className="performance-detail-row">
                  <label htmlFor="review-status">
                    Review Status
                  </label>

                  <select
                    id="review-status"
                    value={reviewForm.status}
                    onChange={(event) =>
                      setReviewForm({
                        ...reviewForm,
                        status: event.target.value,
                      })
                    }
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div className="performance-detail-row">
                  <span>Rating</span>
                  <strong>
                    {getRating(
                      reviewForm.score === ""
                        ? null
                        : Number(reviewForm.score)
                    )}
                  </strong>
                </div>

                <button
                  type="submit"
                  className="performance-modal-close"
                >
                  Save Performance Review
                </button>

              </form>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default Performance;
