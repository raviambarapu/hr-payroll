
import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  Wallet,
  TrendingDown,
  Banknote,
  FileText,
  Search,
  CalendarDays,
  RefreshCw,
  Download,
  UserRound,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import api from "../../services/api";
import "./Payslips.css";

const PAGE_SIZE = 10;

export default function Payslips() {
  const [payslips, setPayslips] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [employeeLoading, setEmployeeLoading] = useState(false);
  const [error, setError] = useState("");
  const [employeeError, setEmployeeError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [showEmployeeDropdown, setShowEmployeeDropdown] =
    useState(false);

  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  });

  const [selectedStatus, setSelectedStatus] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

  // LOAD DATA
  useEffect(() => {
    loadPayslips();
    loadEmployees();
  }, []);

  // LOAD PAYSLIPS
  const loadPayslips = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/payslips");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.items ||
          response.data?.payslips ||
          [];

      setPayslips(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Payslip loading error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to load payslips. Please check the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD EMPLOYEES
  const loadEmployees = async () => {
    try {
      setEmployeeLoading(true);
      setEmployeeError("");

      const response = await api.get("/employees");

      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.items ||
          response.data?.employees ||
          response.data?.data ||
          [];

      setEmployees(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Employee loading error:", err);
      setEmployeeError("Unable to load employees.");
    } finally {
      setEmployeeLoading(false);
    }
  };

  // EMPLOYEE NAME
  const getEmployeeName = (employee) => {
    return (
      employee.full_name ||
      employee.employee_name ||
      employee.name ||
      [employee.first_name, employee.last_name]
        .filter(Boolean)
        .join(" ") ||
      `Employee ${employee.id || ""}`
    );
  };

  // EMPLOYEE CODE
  const getEmployeeCode = (employee) => {
    return String(
      employee.employee_code ||
        employee.employeeCode ||
        employee.code ||
        ""
    );
  };

  // EMPLOYEE SEARCH DROPDOWN
  const filteredEmployees = useMemo(() => {
    const query = searchInput.trim().toLowerCase();

    if (!query) return employees;

    return employees.filter((employee) => {
      const name = getEmployeeName(employee).toLowerCase();
      const code = getEmployeeCode(employee).toLowerCase();

      const id = String(
        employee.id || employee.employee_id || ""
      ).toLowerCase();

      return (
        name.includes(query) ||
        code.includes(query) ||
        id.includes(query)
      );
    });
  }, [employees, searchInput]);

  // SELECT EMPLOYEE
  const selectEmployee = (employee) => {
    const code = getEmployeeCode(employee);
    const name = getEmployeeName(employee);

    const employeeId = employee.id || employee.employee_id;

    const label = `${code || `EMP-${employeeId}`} – ${name}`;

    setSelectedEmployee(employee);
    setSearchInput(label);
    setSearchTerm(label);
    setShowEmployeeDropdown(false);
    setCurrentPage(1);
  };

  // CURRENCY FORMAT
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(Number(amount || 0));
  };

  // PAY PERIOD FORMAT
  const formatPeriod = (month, year) => {
    if (!month || !year) return "-";

    return new Date(
      Number(year),
      Number(month) - 1,
      1
    ).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric"
    });
  };

  // FILTER PAYSLIPS
  const filteredPayslips = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    const dateObject = selectedDate
      ? new Date(`${selectedDate}T00:00:00`)
      : null;

    return payslips.filter((item) => {
      const employeeName = String(
        item.employee_name ||
          `Employee ${item.employee_id || ""}`
      ).toLowerCase();

      const employeeCode = String(
        item.employee_code || ""
      ).toLowerCase();

      const employeeId = String(
        item.employee_id || ""
      ).toLowerCase();

      const period = formatPeriod(
        item.month,
        item.year
      ).toLowerCase();

      let matchesSearch = true;

      if (selectedEmployee) {
        const selectedCode = getEmployeeCode(
          selectedEmployee
        ).toLowerCase();

        const selectedId = String(
          selectedEmployee.id ||
            selectedEmployee.employee_id ||
            ""
        ).toLowerCase();

        const selectedName = getEmployeeName(
          selectedEmployee
        ).toLowerCase();

        matchesSearch =
          (!!selectedCode &&
            employeeCode === selectedCode) ||
          (!!selectedId &&
            employeeId === selectedId) ||
          employeeName === selectedName;
      } else {
        matchesSearch =
          !query ||
          employeeName.includes(query) ||
          employeeCode.includes(query) ||
          employeeId.includes(query) ||
          period.includes(query);
      }

      const matchesDate =
        !dateObject ||
        (Number(item.month) === dateObject.getMonth() + 1 &&
          Number(item.year) === dateObject.getFullYear());

      const status = String(
        item.status || "Generated"
      ).toLowerCase();

      const matchesStatus =
        selectedStatus === "All" ||
        status === selectedStatus.toLowerCase();

      return (
        matchesSearch &&
        matchesDate &&
        matchesStatus
      );
    });
  }, [
    payslips,
    searchTerm,
    selectedDate,
    selectedStatus,
    selectedEmployee
  ]);

  // CORRECTED SUMMARY
  // Summary now uses the same filtered records as the table.
  const summary = useMemo(() => {
    return filteredPayslips.reduce(
      (total, item) => ({
        gross:
          total.gross +
          Number(item.gross_salary || 0),

        deductions:
          total.deductions +
          Number(item.total_deductions || 0),

        net:
          total.net +
          Number(item.net_salary || 0)
      }),
      {
        gross: 0,
        deductions: 0,
        net: 0
      }
    );
  }, [filteredPayslips]);

  // RESET PAGINATION
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    selectedDate,
    selectedStatus,
    selectedEmployee
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPayslips.length / PAGE_SIZE)
  );

  const paginatedPayslips = filteredPayslips.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // SEARCH
  const handleSearch = (event) => {
    event.preventDefault();

    setSearchTerm(searchInput);
    setShowEmployeeDropdown(false);
  };

  // CLEAR FILTERS
  const clearFilters = () => {
    setSearchInput("");
    setSearchTerm("");
    setSelectedStatus("All");
    setSelectedDate("");
    setSelectedEmployee(null);
    setShowEmployeeDropdown(false);
  };

  // STATUS STYLE
  const getStatusClass = (status) => {
    const value = String(
      status || "Generated"
    ).toLowerCase();

    if (value === "paid") return "status-paid";
    if (value === "pending") return "status-pending";
    if (value === "processed") return "status-processed";
    if (value === "failed") return "status-failed";

    return "status-generated";
  };

  // DOWNLOAD PAYSLIP
  const handleDownload = async (item) => {
    try {
      if (!item.id) {
        alert("Payslip ID is missing.");
        return;
      }

      const response = await api.get(
        `/payslips/${item.id}/download`,
        {
          responseType: "blob"
        }
      );

      const fileUrl = window.URL.createObjectURL(
        new Blob([response.data], {
          type: "application/pdf"
        })
      );

      const link = document.createElement("a");

      link.href = fileUrl;

      link.download = `Payslip-${
        item.employee_code || item.employee_id
      }-${item.month}-${item.year}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(fileUrl);
    } catch (err) {
      console.error("Payslip download error:", err);

      alert(
        "Unable to download this payslip. Please check the backend download endpoint."
      );
    }
  };

  return (
    <div className="payslips-page">

      {/* PAGE HEADER */}
      <div className="payslips-header">
        <div>
          <div className="payslips-breadcrumb">
            Payroll <span>/</span> Payslips
          </div>

          <h1>Payslips</h1>

          <p>
            Manage employee salary statements and download payslips.
          </p>
        </div>

        <button
          className="payslips-refresh"
          onClick={() => {
            loadPayslips();
            loadEmployees();
          }}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={loading ? "spin" : ""}
          />
          Refresh Data
        </button>
      </div>

      {/* SUMMARY */}
      <section className="payslip-summary-section">

        <div className="payslip-section-heading">
          <div>
            <span className="payslip-eyebrow">
              PAYROLL OVERVIEW
            </span>

            <h2>Salary Summary</h2>
          </div>

          <span className="summary-caption">
            {selectedDate
              ? `Records for ${formatPeriod(
                  new Date(`${selectedDate}T00:00:00`).getMonth() + 1,
                  new Date(`${selectedDate}T00:00:00`).getFullYear()
                )}`
              : "All available records"}
          </span>
        </div>

        <div className="payslip-summary-grid">

          <div className="payslip-stat-card">
            <div className="stat-icon icon-blue">
              <Users size={21} />
            </div>

            <span className="stat-label">
              Total Payslips
            </span>

            <h3>
              {loading ? "..." : filteredPayslips.length}
            </h3>

            <small>Records for selected filters</small>
          </div>

          <div className="payslip-stat-card">
            <div className="stat-icon icon-cyan">
              <Wallet size={21} />
            </div>

            <span className="stat-label">
              Gross Payroll
            </span>

            <h3>
              {formatCurrency(summary.gross)}
            </h3>

            <small>Total gross salary</small>
          </div>

          <div className="payslip-stat-card">
            <div className="stat-icon icon-orange">
              <TrendingDown size={21} />
            </div>

            <span className="stat-label">
              Total Deductions
            </span>

            <h3>
              {formatCurrency(summary.deductions)}
            </h3>

            <small>Total deductions</small>
          </div>

          <div className="payslip-stat-card">
            <div className="stat-icon icon-green">
              <Banknote size={21} />
            </div>

            <span className="stat-label">
              Net Payroll
            </span>

            <h3>
              {formatCurrency(summary.net)}
            </h3>

            <small>Total take-home salary</small>
          </div>

        </div>
      </section>

      {/* PAYSLIP RECORDS */}
      <section className="payslip-records">

        <div className="records-heading">

          <div className="records-title">

            <div className="records-title-icon">
              <FileText size={25} />
            </div>

            <div>
              <h2>Employee Payslip Records</h2>

              <p>
                Search, filter and download employee payslips.
              </p>
            </div>

          </div>

          <span className="records-count">
            {filteredPayslips.length} Records
          </span>

        </div>

        {/* FILTERS */}
        <form
          className="payslip-filters"
          onSubmit={handleSearch}
        >

          {/* EMPLOYEE SEARCH */}
          <div className="payslip-search-area">

            <div className="payslip-search">
              <Search size={19} />

              <input
                type="text"
                placeholder="Search by employee name, ID or select employee..."
                value={searchInput}
                autoComplete="off"
                onFocus={() =>
                  setShowEmployeeDropdown(true)
                }
                onChange={(event) => {
                  setSearchInput(event.target.value);
                  setSearchTerm(event.target.value);
                  setSelectedEmployee(null);
                  setShowEmployeeDropdown(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setShowEmployeeDropdown(false);
                  }
                }}
              />
            </div>

            {showEmployeeDropdown && (
              <>
                <button
                  type="button"
                  className="employee-dropdown-backdrop"
                  aria-label="Close employee list"
                  onClick={() =>
                    setShowEmployeeDropdown(false)
                  }
                />

                <div className="employee-dropdown">

                  <div className="employee-dropdown-heading">
                    SELECT EMPLOYEE
                  </div>

                  {employeeLoading ? (
                    <div className="employee-dropdown-message">
                      Loading employees...
                    </div>
                  ) : employeeError ? (
                    <div className="employee-dropdown-message employee-dropdown-error">
                      {employeeError}

                      <button
                        type="button"
                        onClick={loadEmployees}
                      >
                        Retry
                      </button>
                    </div>
                  ) : filteredEmployees.length === 0 ? (
                    <div className="employee-dropdown-message">
                      No employees found.
                    </div>
                  ) : (
                    filteredEmployees.map((employee) => {
                      const code =
                        getEmployeeCode(employee) ||
                        `EMP-${employee.id || employee.employee_id}`;

                      const name =
                        getEmployeeName(employee);

                      const isSelected =
                        selectedEmployee &&
                        String(
                          selectedEmployee.id ||
                            selectedEmployee.employee_id
                        ) ===
                          String(
                            employee.id ||
                              employee.employee_id
                          );

                      return (
                        <button
                          type="button"
                          className={`employee-option ${
                            isSelected ? "selected" : ""
                          }`}
                          key={
                            employee.id ||
                            employee.employee_id ||
                            code
                          }
                          onClick={() =>
                            selectEmployee(employee)
                          }
                        >
                          <span className="employee-option-icon">
                            <UserRound size={16} />
                          </span>

                          <span className="employee-option-text">
                            <strong>{code}</strong>
                            <span> – {name}</span>
                          </span>
                        </button>
                      );
                    })
                  )}

                </div>
              </>
            )}

          </div>

          {/* DATE FILTER */}
          <div className="payslip-period">
            <CalendarDays size={19} />

            <input
              type="date"
              aria-label="Select payslip date"
              value={selectedDate}
              onChange={(event) =>
                setSelectedDate(event.target.value)
              }
            />
          </div>

          {/* STATUS FILTER */}
          <select
            className="payslip-status-filter"
            value={selectedStatus}
            onChange={(event) =>
              setSelectedStatus(event.target.value)
            }
          >
            <option value="All">All Statuses</option>
            <option value="Generated">Generated</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Processed">Processed</option>
            <option value="Failed">Failed</option>
          </select>

          {/* SEARCH BUTTON */}
          <button
            className="payslip-search-button"
            type="submit"
          >
            <Search size={18} />
            Search
          </button>

        </form>

        <div className="filter-actions">
          <button
            type="button"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="payslip-error">
            {error}

            <button onClick={loadPayslips}>
              Try Again
            </button>
          </div>
        )}

        {/* TABLE */}
        <div className="payslip-table-wrapper">

          <table className="payslip-table">

            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>EMPLOYEE ID</th>
                <th>PAY PERIOD</th>
                <th>GROSS PAY</th>
                <th>DEDUCTIONS</th>
                <th>NET PAY</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="8" className="table-message">
                    Loading payslip records...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="8" className="table-message">
                    Payslip records could not be loaded.
                  </td>
                </tr>
              ) : paginatedPayslips.length === 0 ? (
                <tr>
                  <td colSpan="8">
                    <div className="payslip-empty-state">

                      <div className="empty-icon">
                        <FileText size={35} />
                      </div>

                      <h3>No Payslip Records Found</h3>

                      <p>
                        {payslips.length === 0
                          ? "Payslips will appear here after payroll has been processed and PDFs have been generated."
                          : "No records match your search or filters. Try changing your selection."}
                      </p>

                    </div>
                  </td>
                </tr>
              ) : (
                paginatedPayslips.map((item) => (
                  <tr key={item.id}>

                    <td>
                      <div className="payslip-employee">

                        <div className="employee-avatar">
                          {(item.employee_name || "E")
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <strong>
                          {item.employee_name ||
                            `Employee #${item.employee_id}`}
                        </strong>

                      </div>
                    </td>

                    <td>
                      {item.employee_code ||
                        item.employee_id ||
                        "-"}
                    </td>

                    <td>
                      {formatPeriod(
                        item.month,
                        item.year
                      )}
                    </td>

                    <td>
                      {formatCurrency(item.gross_salary)}
                    </td>

                    <td>
                      {formatCurrency(item.total_deductions)}
                    </td>

                    <td className="net-pay-cell">
                      {formatCurrency(item.net_salary)}
                    </td>

                    <td>
                      <span
                        className={`payslip-status ${getStatusClass(item.status)}`}
                      >
                        {item.status || "Generated"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="payslip-download-button"
                        title="Download payslip PDF"
                        onClick={() =>
                          handleDownload(item)
                        }
                      >
                        <Download size={17} />
                      </button>
                    </td>

                  </tr>
                ))
              )}

            </tbody>
          </table>

        </div>

        {/* PAGINATION */}
        {!loading && filteredPayslips.length > 0 && (
          <div className="payslip-pagination">

            <span>
              Showing{" "}
              {(currentPage - 1) * PAGE_SIZE + 1}
              {" "}to{" "}
              {Math.min(
                currentPage * PAGE_SIZE,
                filteredPayslips.length
              )}
              {" "}of {filteredPayslips.length} records
            </span>

            <div className="pagination-controls">

              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() =>
                  setCurrentPage((page) => page - 1)
                }
              >
                <ChevronLeft size={17} />
              </button>

              <span className="active-page">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setCurrentPage((page) => page + 1)
                }
              >
                <ChevronRight size={17} />
              </button>

            </div>

          </div>
        )}

      </section>

      <div className="payslip-footer">
        PayFlow HR & Payroll Management
      </div>

    </div>
  );
}
