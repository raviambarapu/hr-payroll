
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FileText,
  Users,
  Clock,
  ShieldCheck,
  Plus,
  Search,
  RotateCcw,
  Eye,
  Download,
  Pencil,
  Trash2,
  X,
  BarChart3,
  Upload,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import api from "../../services/api";
import "./Documents.css";

const STORAGE_KEY = "payflow_documents";

const readDocuments = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
};

const getItems = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

export default function Documents() {
  // Document records
  const [documents, setDocuments] = useState(readDocuments);

  // Employee and department records from backend
  const [employeeList, setEmployeeList] = useState([]);
  const [departmentList, setDepartmentList] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [dataError, setDataError] = useState("");

  // Page states
  const [activeTab, setActiveTab] = useState("register");
  const [search, setSearch] = useState("");

  // Filters
  const [department, setDepartment] = useState("All Departments");
  const [employee, setEmployee] = useState("All Employees");
  const [documentType, setDocumentType] = useState("All Types");
  const [status, setStatus] = useState("All Status");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);

  // Uploaded file data
  const [fileData, setFileData] = useState({});
  const fileInputRef = useRef(null);

  // Upload form
  const [form, setForm] = useState({
    employeeId: "",
    employeeName: "",
    department: "",
    name: "",
    type: "ID Proof",
    expiryDate: "",
    file: null,
  });

  const pageSize = 5;

  // --------------------------------------------------
  // LOAD EMPLOYEES AND DEPARTMENTS FROM BACKEND
  // --------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const loadEmployeeAndDepartmentData = async () => {
      try {
        setLoadingOptions(true);
        setDataError("");

        const [employeeResponse, departmentResponse] =
          await Promise.all([
            api.get("/employees"),
            api.get("/departments"),
          ]);

        if (!isMounted) return;

        const employees = getItems(employeeResponse.data);
        const departments = getItems(departmentResponse.data);

        setEmployeeList(employees);
        setDepartmentList(departments);
      } catch (error) {
        console.error(
          "Unable to load employee and department data:",
          error
        );

        if (isMounted) {
          setDataError(
            "Unable to load employees and departments. Please check your backend."
          );
        }
      } finally {
        if (isMounted) {
          setLoadingOptions(false);
        }
      }
    };

    loadEmployeeAndDepartmentData();

    return () => {
      isMounted = false;
    };
  }, []);

  // --------------------------------------------------
  // EMPLOYEE AND DEPARTMENT HELPER FUNCTIONS
  // --------------------------------------------------

  const getEmployeeName = (emp) => {
    return `${emp.first_name || ""} ${emp.last_name || ""}`.trim();
  };

  const getDepartmentName = (dept) => {
    return dept.department_name || dept.name || dept.title || "";
  };

  const getEmployeeDepartmentName = (emp) => {
    // Use department name directly if the API provides it
    if (emp.department_name) {
      return emp.department_name;
    }

    // Otherwise find department using department_id
    const matchedDepartment = departmentList.find(
      (dept) =>
        String(dept.id) === String(emp.department_id)
    );

    return matchedDepartment
      ? getDepartmentName(matchedDepartment)
      : "";
  };

  // Department dropdown options
  const departmentOptions = [
    "All Departments",
    ...departmentList
      .map(getDepartmentName)
      .filter(Boolean),
  ];

  // Filter employees according to selected department
  const filteredEmployeeList =
    department === "All Departments"
      ? employeeList
      : employeeList.filter(
          (emp) =>
            getEmployeeDepartmentName(emp) === department
        );

  // --------------------------------------------------
  // SAVE DOCUMENTS
  // --------------------------------------------------

  const saveDocuments = (updated) => {
    setDocuments(updated);

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );
  };

  // --------------------------------------------------
  // DOCUMENT STATUS
  // --------------------------------------------------

  const getStatus = (expiryDate, currentStatus) => {
    if (currentStatus === "Pending") {
      return "Pending";
    }

    if (!expiryDate) {
      return currentStatus || "Verified";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(`${expiryDate}T00:00:00`);

    const days = Math.ceil(
      (expiry - today) / (1000 * 60 * 60 * 24)
    );

    if (days < 0) return "Expired";
    if (days <= 30) return "Expiring Soon";

    return currentStatus || "Verified";
  };

  // --------------------------------------------------
  // FILTER DOCUMENTS
  // --------------------------------------------------

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        !searchText ||
        [
          doc.id,
          doc.employeeId,
          doc.employeeName,
          doc.name,
          doc.type,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(searchText)
        );

      const matchesDepartment =
        department === "All Departments" ||
        doc.department === department;

      const matchesEmployee =
        employee === "All Employees" ||
        doc.employeeName === employee;

      const matchesType =
        documentType === "All Types" ||
        doc.type === documentType;

      const currentStatus = getStatus(
        doc.expiryDate,
        doc.status
      );

      const matchesStatus =
        status === "All Status" ||
        currentStatus === status;

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesEmployee &&
        matchesType &&
        matchesStatus
      );
    });
  }, [
    documents,
    search,
    department,
    employee,
    documentType,
    status,
  ]);

  // --------------------------------------------------
  // PAGINATION
  // --------------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDocuments.length / pageSize)
  );

  const visibleDocuments = filteredDocuments.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // --------------------------------------------------
  // SUMMARY COUNTS
  // --------------------------------------------------

  const verifiedCount = documents.filter(
    (doc) =>
      getStatus(doc.expiryDate, doc.status) === "Verified"
  ).length;

  const pendingCount = documents.filter(
    (doc) =>
      getStatus(doc.expiryDate, doc.status) === "Pending"
  ).length;

  const employeeCount = new Set(
    documents.map((doc) => doc.employeeId)
  ).size;

  // --------------------------------------------------
  // RESET FORM
  // --------------------------------------------------

  const resetForm = () => {
    setForm({
      employeeId: "",
      employeeName: "",
      department: "",
      name: "",
      type: "ID Proof",
      expiryDate: "",
      file: null,
    });

    setEditingId(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // --------------------------------------------------
  // OPEN UPLOAD MODAL
  // --------------------------------------------------

  const openAddModal = () => {
    resetForm();
    setModalOpen(true);
  };

  // --------------------------------------------------
  // OPEN EDIT MODAL
  // --------------------------------------------------

  const openEditModal = (doc) => {
    setEditingId(doc.id);

    setForm({
      employeeId: doc.employeeId,
      employeeName: doc.employeeName,
      department: doc.department || "",
      name: doc.name,
      type: doc.type,
      expiryDate: doc.expiryDate || "",
      file: null,
    });

    setModalOpen(true);
  };

  // --------------------------------------------------
  // HANDLE FILE UPLOAD
  // --------------------------------------------------

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setForm((previous) => ({
      ...previous,
      file,
      name: previous.name || file.name,
    }));
  };

  // --------------------------------------------------
  // SUBMIT DOCUMENT
  // --------------------------------------------------

  const handleSubmit = (event) => {
    event.preventDefault();

    if (
      !form.employeeId.trim() ||
      !form.employeeName.trim() ||
      !form.name.trim()
    ) {
      alert(
        "Please enter employee details and document name."
      );
      return;
    }

    const existing = documents.find(
      (doc) => doc.id === editingId
    );

    const updatedDocument = {
      id:
        editingId ||
        `DOC${String(Date.now()).slice(-6)}`,

      employeeId: form.employeeId.trim(),
      employeeName: form.employeeName.trim(),
      department: form.department.trim(),
      name: form.name.trim(),
      type: form.type,

      uploadDate:
        existing?.uploadDate ||
        new Date().toISOString().slice(0, 10),

      expiryDate: form.expiryDate,

      status: existing?.status || "Pending",
    };

    const updated = editingId
      ? documents.map((doc) =>
          doc.id === editingId
            ? updatedDocument
            : doc
        )
      : [updatedDocument, ...documents];

    // Read uploaded file
    if (form.file) {
      const reader = new FileReader();

      reader.onload = () => {
        setFileData((previous) => ({
          ...previous,
          [updatedDocument.id]: {
            data: reader.result,
            name: form.file.name,
            type: form.file.type,
          },
        }));
      };

      reader.readAsDataURL(form.file);
    }

    saveDocuments(updated);

    setModalOpen(false);
    resetForm();
  };

  // --------------------------------------------------
  // DELETE DOCUMENT
  // --------------------------------------------------

  const deleteDocument = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this document?"
    );

    if (!confirmed) return;

    saveDocuments(
      documents.filter((doc) => doc.id !== id)
    );

    setFileData((previous) => {
      const updated = { ...previous };
      delete updated[id];
      return updated;
    });
  };

  // --------------------------------------------------
  // DOWNLOAD DOCUMENT
  // --------------------------------------------------

  const downloadDocument = (doc) => {
    const file = fileData[doc.id];

    if (!file?.data) {
      alert(
        "The original uploaded file is not available in this browser session."
      );
      return;
    }

    const link = document.createElement("a");

    link.href = file.data;
    link.download = file.name || doc.name;

    link.click();
  };

  // --------------------------------------------------
  // RESET FILTERS
  // --------------------------------------------------

  const resetFilters = () => {
    setSearch("");
    setDepartment("All Departments");
    setEmployee("All Employees");
    setDocumentType("All Types");
    setStatus("All Status");
    setCurrentPage(1);
  };

  // --------------------------------------------------
  // CHANGE DOCUMENT STATUS
  // --------------------------------------------------

  const changeStatus = (doc, newStatus) => {
    const updated = documents.map((item) =>
      item.id === doc.id
        ? { ...item, status: newStatus }
        : item
    );

    saveDocuments(updated);
    setSelectedDocument(null);
  };

  // --------------------------------------------------
  // PAGE UI
  // --------------------------------------------------

  return (
    <div className="documents-page">

      {/* PAGE HEADING */}

      <div className="documents-heading">
        <div>
          <h1>Documents Management</h1>
          <p>
            Upload, manage and organize employee documents
          </p>
        </div>

        <button
          className="documents-primary-btn"
          onClick={openAddModal}
        >
          <Plus size={19} />
          Upload Document
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="documents-summary">

        <div className="document-stat-card purple">
          <div className="document-stat-icon">
            <FileText size={29} />
          </div>

          <div>
            <span>Total Documents</span>
            <strong>{documents.length}</strong>
          </div>
        </div>

        <div className="document-stat-card blue">
          <div className="document-stat-icon">
            <Users size={29} />
          </div>

          <div>
            <span>Employees with Documents</span>
            <strong>{employeeCount}</strong>
          </div>
        </div>

        <div className="document-stat-card yellow">
          <div className="document-stat-icon">
            <Clock size={29} />
          </div>

          <div>
            <span>Pending Review</span>
            <strong>{pendingCount}</strong>
          </div>
        </div>

        <div className="document-stat-card green">
          <div className="document-stat-icon">
            <ShieldCheck size={29} />
          </div>

          <div>
            <span>Verified Documents</span>
            <strong>{verifiedCount}</strong>
          </div>
        </div>

      </div>

      {/* FILTER SECTION */}

      <div className="documents-filter-card">

        {/* DEPARTMENT FILTER */}

        <div className="document-filter-field">
          <label>Department</label>

          <select
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setEmployee("All Employees");
              setCurrentPage(1);
            }}
          >
            {departmentOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* EMPLOYEE FILTER */}

        <div className="document-filter-field">
          <label>Employee</label>

          <select
            value={employee}
            onChange={(e) => {
              setEmployee(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="All Employees">
              {loadingOptions
                ? "Loading employees..."
                : "All Employees"}
            </option>

            {filteredEmployeeList.map((emp) => {
              const name = getEmployeeName(emp);

              return (
                <option key={emp.id} value={name}>
                  {emp.employee_code
                    ? `${emp.employee_code} - ${name}`
                    : name}
                </option>
              );
            })}
          </select>
        </div>

        {/* DOCUMENT TYPE FILTER */}

        <div className="document-filter-field">
          <label>Document Type</label>

          <select
            value={documentType}
            onChange={(e) => {
              setDocumentType(e.target.value);
              setCurrentPage(1);
            }}
          >
            {[
              "All Types",
              "ID Proof",
              "Appointment Letter",
              "Offer Letter",
              "Experience Letter",
              "Education Certificate",
              "Other",
            ].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* STATUS FILTER */}

        <div className="document-filter-field">
          <label>Status</label>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setCurrentPage(1);
            }}
          >
            {[
              "All Status",
              "Verified",
              "Pending",
              "Expiring Soon",
              "Expired",
            ].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* SEARCH BUTTON */}

        <button
          className="documents-search-btn"
          onClick={() => setCurrentPage(1)}
        >
          <Search size={17} />
          Search
        </button>

        {/* RESET BUTTON */}

        <button
          className="documents-reset-btn"
          onClick={resetFilters}
        >
          <RotateCcw size={16} />
          Reset
        </button>

      </div>

      {dataError && (
        <p role="alert" style={{ color: "#dc2626", fontSize: "13px" }}>
          {dataError}
        </p>
      )}

      {/* DOCUMENT REGISTER CARD */}

      <div className="documents-register-card">

        {/* TABS */}

        <div className="documents-tabs">

          <button
            className={
              activeTab === "register" ? "active" : ""
            }
            onClick={() => setActiveTab("register")}
          >
            <FileText size={19} />
            Document Register
          </button>

          <button
            className={
              activeTab === "analytics" ? "active" : ""
            }
            onClick={() => setActiveTab("analytics")}
          >
            <BarChart3 size={19} />
            Document Analytics
          </button>

        </div>

        {/* REGISTER TAB */}

        {activeTab === "register" ? (

          <div className="documents-table-section">

            <h2>Document Register</h2>

            <div className="documents-table-scroll">

              <table className="documents-table">

                <thead>
                  <tr>
                    <th className="check-column"></th>
                    <th>Document ID</th>
                    <th>Employee ID</th>
                    <th>Employee Name</th>
                    <th>Document Name</th>
                    <th>Document Type</th>
                    <th>Upload Date</th>
                    <th>Expiry Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {visibleDocuments.map((doc) => {
                    const currentStatus = getStatus(
                      doc.expiryDate,
                      doc.status
                    );

                    return (
                      <tr key={doc.id}>

                        <td></td>

                        <td>{doc.id}</td>

                        <td>{doc.employeeId}</td>

                        <td>{doc.employeeName}</td>

                        <td className="document-name-cell">
                          {doc.name}
                        </td>

                        <td>{doc.type}</td>

                        <td>{doc.uploadDate}</td>

                        <td>{doc.expiryDate || "-"}</td>

                        <td>
                          <span
                            className={`document-status ${currentStatus
                              .toLowerCase()
                              .replaceAll(" ", "-")}`}
                          >
                            {currentStatus}
                          </span>
                        </td>

                        <td>
                          <div className="document-actions">

                            <button
                              title="View"
                              onClick={() =>
                                setSelectedDocument(doc)
                              }
                            >
                              <Eye size={17} />
                            </button>

                            <button
                              title="Download"
                              onClick={() =>
                                downloadDocument(doc)
                              }
                            >
                              <Download size={17} />
                            </button>

                            <button
                              title="Edit"
                              onClick={() =>
                                openEditModal(doc)
                              }
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className="delete"
                              title="Delete"
                              onClick={() =>
                                deleteDocument(doc.id)
                              }
                            >
                              <Trash2 size={16} />
                            </button>

                          </div>
                        </td>

                      </tr>
                    );
                  })}

                  {/* EMPTY STATE */}

                  {visibleDocuments.length === 0 && (
                    <tr>
                      <td
                        colSpan="10"
                        className="documents-empty"
                      >
                        <FileText size={30} />

                        <strong>No documents found</strong>

                        <span>
                          Upload a document to get started.
                        </span>
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

            {/* PAGINATION */}

            <div className="documents-pagination">

              <span>
                Showing{" "}
                {filteredDocuments.length === 0
                  ? 0
                  : (currentPage - 1) * pageSize + 1}

                {" "}to{" "}

                {Math.min(
                  currentPage * pageSize,
                  filteredDocuments.length
                )}

                {" "}of {filteredDocuments.length} entries
              </span>

              <div className="document-page-buttons">

                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                >
                  <ChevronsLeft size={17} />
                </button>

                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.max(1, p - 1))
                  }
                  disabled={currentPage === 1}
                >
                  <ChevronLeft size={17} />
                </button>

                <button className="current">
                  {currentPage}
                </button>

                <button
                  onClick={() =>
                    setCurrentPage((p) =>
                      Math.min(totalPages, p + 1)
                    )
                  }
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight size={17} />
                </button>

                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                >
                  <ChevronsRight size={17} />
                </button>

              </div>

            </div>

          </div>

        ) : (

          /* ANALYTICS TAB */

          <div className="documents-analytics">

            <h2>Document Analytics</h2>

            <div className="document-analytics-grid">

              <div>
                <span>Verified Documents</span>
                <strong>{verifiedCount}</strong>
                <small>
                  Documents marked as verified
                </small>
              </div>

              <div>
                <span>Pending Documents</span>
                <strong>{pendingCount}</strong>
                <small>
                  Documents awaiting review
                </small>
              </div>

              <div>
                <span>Other Documents</span>
                <strong>
                  {documents.length -
                    verifiedCount -
                    pendingCount}
                </strong>
                <small>
                  Expired or expiring documents
                </small>
              </div>

            </div>

          </div>

        )}

      </div>

      {/* UPLOAD / EDIT DOCUMENT MODAL */}

      {modalOpen && (

        <div className="documents-modal-overlay">

          <form
            className="documents-modal"
            onSubmit={handleSubmit}
          >

            <div className="documents-modal-header">

              <div>
                <h2>
                  {editingId
                    ? "Edit Document"
                    : "Upload Document"}
                </h2>

                <p>
                  Enter employee and document details
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  resetForm();
                }}
              >
                <X size={21} />
              </button>

            </div>

            <div className="documents-form-grid">

              <div>
                <label>Employee ID *</label>

                <input
                  value={form.employeeId}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      employeeId: e.target.value,
                    })
                  }
                  placeholder="Enter employee ID"
                  required
                />
              </div>

              <div>
                <label>Employee Name *</label>

                <input
                  value={form.employeeName}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      employeeName: e.target.value,
                    })
                  }
                  placeholder="Enter employee name"
                  required
                />
              </div>

              <div>
                <label>Department</label>

                <input
                  value={form.department}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      department: e.target.value,
                    })
                  }
                  placeholder="Enter department"
                />
              </div>

              <div>
                <label>Document Type *</label>

                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      type: e.target.value,
                    })
                  }
                >
                  <option>ID Proof</option>
                  <option>Appointment Letter</option>
                  <option>Offer Letter</option>
                  <option>Experience Letter</option>
                  <option>Education Certificate</option>
                  <option>Other</option>
                </select>
              </div>

              <div className="full-width">
                <label>Document Name *</label>

                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                    })
                  }
                  placeholder="Enter document name"
                  required
                />
              </div>

              <div>
                <label>Expiry Date</label>

                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      expiryDate: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label>Choose File</label>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={handleFileChange}
                />
              </div>

            </div>

            <div className="documents-modal-footer">

              <button
                type="button"
                className="documents-cancel-btn"
                onClick={() => {
                  setModalOpen(false);
                  resetForm();
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="documents-primary-btn"
              >
                <Upload size={17} />

                {editingId
                  ? "Save Changes"
                  : "Upload Document"}
              </button>

            </div>

          </form>

        </div>

      )}

      {/* DOCUMENT DETAILS MODAL */}

      {selectedDocument && (

        <div
          className="documents-modal-overlay"
          onClick={() => setSelectedDocument(null)}
        >

          <div
            className="documents-view-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="documents-modal-header">

              <div>
                <h2>Document Details</h2>
                <p>{selectedDocument.id}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDocument(null)}
              >
                <X size={21} />
              </button>

            </div>

            <div className="document-detail-list">

              <p>
                <span>Employee</span>
                <strong>
                  {selectedDocument.employeeName}
                </strong>
              </p>

              <p>
                <span>Employee ID</span>
                <strong>
                  {selectedDocument.employeeId}
                </strong>
              </p>

              <p>
                <span>Department</span>
                <strong>
                  {selectedDocument.department || "-"}
                </strong>
              </p>

              <p>
                <span>Document Name</span>
                <strong>
                  {selectedDocument.name}
                </strong>
              </p>

              <p>
                <span>Document Type</span>
                <strong>
                  {selectedDocument.type}
                </strong>
              </p>

              <p>
                <span>Upload Date</span>
                <strong>
                  {selectedDocument.uploadDate}
                </strong>
              </p>

              <p>
                <span>Expiry Date</span>
                <strong>
                  {selectedDocument.expiryDate || "-"}
                </strong>
              </p>

            </div>

            <div className="documents-review-actions">

              <button
                onClick={() =>
                  changeStatus(selectedDocument, "Verified")
                }
              >
                <ShieldCheck size={16} />
                Mark Verified
              </button>

              <button
                onClick={() =>
                  changeStatus(selectedDocument, "Pending")
                }
              >
                <Clock size={16} />
                Mark Pending
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}
