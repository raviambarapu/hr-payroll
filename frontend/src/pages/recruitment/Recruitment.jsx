
import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import "./Recruitment.css";

const initialForm = {
  job_title: "",
  department: "",
  location: "",
  employment_type: "Full-time",
  experience: "",
  salary_range: "",
  openings: 1,
  description: "",
  requirements: "",
  status: "Active",
  closing_date: "",
};

const modalOverlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(15, 23, 42, 0.55)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: "20px",
  zIndex: 1000,
};

const modalContent = {
  background: "#ffffff",
  width: "100%",
  maxWidth: "760px",
  maxHeight: "90vh",
  overflowY: "auto",
  borderRadius: "12px",
  padding: "26px",
  boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
};

const inputStyle = {
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #d9deea",
  borderRadius: "7px",
  fontSize: "14px",
  boxSizing: "border-box",
  background: "#ffffff",
};

const labelStyle = {
  display: "block",
  fontSize: "13px",
  fontWeight: 600,
  marginBottom: "7px",
  color: "#334155",
};

const fieldStyle = {
  display: "flex",
  flexDirection: "column",
};

function getErrorMessage(error) {
  const detail = error?.response?.data?.detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return detail || error.message || "Something went wrong.";
}

function getJobValue(job, snakeCase, camelCase) {
  return job?.[snakeCase] ?? job?.[camelCase] ?? "";
}

function normalizeJob(job) {
  return {
    ...job,
    job_title: getJobValue(job, "job_title", "jobTitle"),
    employment_type: getJobValue(
      job,
      "employment_type",
      "employmentType"
    ),
    salary_range: getJobValue(job, "salary_range", "salaryRange"),
    posted_date: getJobValue(job, "posted_date", "postedDate"),
    closing_date: getJobValue(job, "closing_date", "closingDate"),
  };
}

export default function Recruitment() {
  // ----------------------------------------
  // STATES
  // ----------------------------------------

  const [jobs, setJobs] = useState([]);

  const [summary, setSummary] = useState({
    totalJobs: 0,
    activeJobs: 0,
    totalCandidates: 0,
    selectedCandidates: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);

  const [form, setForm] = useState(initialForm);

  // ----------------------------------------
  // LOAD JOBS AND SUMMARY
  // ----------------------------------------

  const loadRecruitmentData = async () => {
    try {
      setLoading(true);
      setError("");

      const [jobsResponse, summaryResponse] = await Promise.all([
        api.get("/recruitment/jobs"),
        api.get("/recruitment/summary"),
      ]);

      const jobsData = Array.isArray(jobsResponse.data)
        ? jobsResponse.data
        : [];

      setJobs(jobsData.map(normalizeJob));

      const data = summaryResponse.data || {};

      setSummary({
        totalJobs: data.totalJobs ?? data.total_jobs ?? 0,
        activeJobs: data.activeJobs ?? data.active_jobs ?? 0,
        totalCandidates:
          data.totalCandidates ?? data.total_candidates ?? 0,
        selectedCandidates:
          data.selectedCandidates ?? data.selected_candidates ?? 0,
      });
    } catch (err) {
      console.error("Recruitment loading error:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecruitmentData();
  }, []);

  // ----------------------------------------
  // FORM INPUT HANDLING
  // ----------------------------------------

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "openings" ? Number(value) : value,
    }));
  };

  // ----------------------------------------
  // OPEN ADD JOB MODAL
  // ----------------------------------------

  const openAddModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setError("");
    setModalOpen(true);
  };

  // ----------------------------------------
  // OPEN EDIT JOB MODAL
  // ----------------------------------------

  const openEditModal = (job) => {
    setEditingId(job.id);

    setForm({
      job_title: job.job_title || "",
      department: job.department || "",
      location: job.location || "",
      employment_type: job.employment_type || "Full-time",
      experience: job.experience || "",
      salary_range: job.salary_range || "",
      openings: job.openings || 1,
      description: job.description || "",
      requirements: job.requirements || "",
      status: job.status || "Active",
      closing_date: job.closing_date || "",
    });

    setError("");
    setModalOpen(true);
  };

  // ----------------------------------------
  // CLOSE MODAL
  // ----------------------------------------

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(initialForm);
    setError("");
  };

  // ----------------------------------------
  // ADD / UPDATE JOB
  // ----------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.job_title.trim()) {
      setError("Please enter the job title.");
      return;
    }

    if (!form.department.trim()) {
      setError("Please enter the department.");
      return;
    }

    if (!form.location.trim()) {
      setError("Please enter the job location.");
      return;
    }

    if (!Number.isInteger(Number(form.openings)) ||
        Number(form.openings) < 1) {
      setError("Number of openings must be at least 1.");
      return;
    }

    if (
      form.closing_date &&
      form.closing_date < new Date().toISOString().slice(0, 10)
    ) {
      setError("Closing date cannot be in the past.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        job_title: form.job_title.trim(),
        department: form.department.trim(),
        location: form.location.trim(),
        employment_type: form.employment_type,
        experience: form.experience.trim() || null,
        salary_range: form.salary_range.trim() || null,
        openings: Number(form.openings),
        description: form.description.trim() || null,
        requirements: form.requirements.trim() || null,
        status: form.status,
        closing_date: form.closing_date || null,
      };

      if (editingId !== null) {
        await api.put(
          `/recruitment/jobs/${editingId}`,
          payload
        );
      } else {
        await api.post("/recruitment/jobs", payload);
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(initialForm);

      await loadRecruitmentData();
    } catch (err) {
      console.error("Job save error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // ----------------------------------------
  // DELETE JOB
  // ----------------------------------------

  const handleDelete = async (jobId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this job opening?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(`/recruitment/jobs/${jobId}`);

      await loadRecruitmentData();
    } catch (err) {
      console.error("Job deletion error:", err);
      setError(getErrorMessage(err));
    }
  };

  // ----------------------------------------
  // VIEW JOB DETAILS
  // ----------------------------------------

  const handleView = (job) => {
    setSelectedJob(job);
    setViewModalOpen(true);
  };

  // ----------------------------------------
  // SEARCH JOBS
  // ----------------------------------------

  const filteredJobs = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    if (!searchText) return jobs;

    return jobs.filter((job) => {
      const values = [
        job.job_title,
        job.department,
        job.location,
        job.employment_type,
        job.status,
      ];

      return values.some((value) =>
        String(value || "").toLowerCase().includes(searchText)
      );
    });
  }, [jobs, search]);

  // ----------------------------------------
  // RENDER
  // ----------------------------------------

  return (
    <div className="recruitment-page">

      {/* PAGE HEADER */}

      <div className="recruitment-header">
        <div>
          <span className="recruitment-eyebrow">
            TALENT MANAGEMENT
          </span>

          <h1>Recruitment</h1>

          <p>
            Manage job openings, candidates and hiring activities.
          </p>
        </div>

        <button
          className="add-job-button"
          type="button"
          onClick={openAddModal}
        >
          + Add Job Opening
        </button>
      </div>

      {/* PAGE ERROR */}

      {error && !modalOpen && (
        <div
          role="alert"
          style={{
            background: "#fee2e2",
            color: "#991b1b",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
          }}
        >
          {error}

          <button
            type="button"
            onClick={() => setError("")}
            style={{
              float: "right",
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "inherit",
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="recruitment-stats">

        <div className="recruitment-card">
          <span>Total Jobs</span>
          <h2>{loading ? "..." : summary.totalJobs}</h2>
        </div>

        <div className="recruitment-card">
          <span>Active Jobs</span>
          <h2>{loading ? "..." : summary.activeJobs}</h2>
        </div>

        <div className="recruitment-card">
          <span>Total Candidates</span>
          <h2>{loading ? "..." : summary.totalCandidates}</h2>
        </div>

        <div className="recruitment-card">
          <span>Selected Candidates</span>
          <h2>{loading ? "..." : summary.selectedCandidates}</h2>
        </div>

      </div>

      {/* JOB OPENINGS TABLE */}

      <div className="recruitment-table-panel">

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "20px",
          }}
        >
          <div>
            <h2>Job Openings</h2>
            <p>Your recruitment opportunities will appear here.</p>
          </div>

          <input
            type="search"
            placeholder="Search job openings..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            style={{
              ...inputStyle,
              maxWidth: "260px",
            }}
          />
        </div>

        {loading ? (
          <div className="recruitment-empty">
            Loading job openings...
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="recruitment-empty">
            {search
              ? "No matching job openings found."
              : "No job openings available."}
          </div>
        ) : (
          <div style={{ width: "100%", overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: "850px",
              }}
            >
              <thead>
                <tr style={{ background: "#f2edff" }}>
                  {[
                    "Job Title",
                    "Department",
                    "Location",
                    "Employment Type",
                    "Openings",
                    "Status",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: "14px",
                        textAlign: "left",
                        fontSize: "13px",
                        color: "#334155",
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredJobs.map((job) => (
                  <tr
                    key={job.id}
                    style={{
                      borderBottom: "1px solid #e9eaf0",
                    }}
                  >
                    <td style={{ padding: "14px" }}>
                      <strong>{job.job_title}</strong>
                    </td>

                    <td style={{ padding: "14px" }}>
                      {job.department}
                    </td>

                    <td style={{ padding: "14px" }}>
                      {job.location}
                    </td>

                    <td style={{ padding: "14px" }}>
                      {job.employment_type}
                    </td>

                    <td style={{ padding: "14px" }}>
                      {job.openings}
                    </td>

                    <td style={{ padding: "14px" }}>
                      <span>{job.status}</span>
                    </td>

                    <td style={{ padding: "14px" }}>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                        }}
                      >
                        <button
                          type="button"
                          title="View Job"
                          onClick={() => handleView(job)}
                        >
                          View
                        </button>

                        <button
                          type="button"
                          title="Edit Job"
                          onClick={() => openEditModal(job)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          title="Delete Job"
                          onClick={() => handleDelete(job.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* ADD / EDIT JOB MODAL */}

      {modalOpen && (
        <div
          style={modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <form
            style={modalContent}
            onSubmit={handleSubmit}
          >

            {/* MODAL HEADER */}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "22px",
              }}
            >
              <div>
                <h2 style={{ margin: "0 0 6px" }}>
                  {editingId !== null
                    ? "Edit Job Opening"
                    : "Add Job Opening"}
                </h2>

                <p style={{ margin: 0, color: "#64748b" }}>
                  Enter the job information below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "25px",
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            </div>

            {/* MODAL ERROR */}

            {error && (
              <div
                role="alert"
                style={{
                  background: "#fee2e2",
                  color: "#991b1b",
                  padding: "11px",
                  borderRadius: "7px",
                  marginBottom: "16px",
                  fontSize: "13px",
                }}
              >
                {error}
              </div>
            )}

            {/* FORM FIELDS */}

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "18px",
              }}
            >

              <div style={fieldStyle}>
                <label style={labelStyle}>Job Title *</label>

                <input
                  style={inputStyle}
                  type="text"
                  name="job_title"
                  value={form.job_title}
                  onChange={handleChange}
                  placeholder="Enter job title"
                  maxLength={150}
                  required
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Department *</label>

                <input
                  style={inputStyle}
                  type="text"
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="Enter department"
                  maxLength={100}
                  required
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Location *</label>

                <input
                  style={inputStyle}
                  type="text"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Enter job location"
                  maxLength={150}
                  required
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>
                  Employment Type
                </label>

                <select
                  style={inputStyle}
                  name="employment_type"
                  value={form.employment_type}
                  onChange={handleChange}
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Experience</label>

                <input
                  style={inputStyle}
                  type="text"
                  name="experience"
                  value={form.experience}
                  onChange={handleChange}
                  placeholder="e.g. 0-2 Years"
                  maxLength={100}
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Salary Range</label>

                <input
                  style={inputStyle}
                  type="text"
                  name="salary_range"
                  value={form.salary_range}
                  onChange={handleChange}
                  placeholder="e.g. ₹4-6 LPA"
                  maxLength={100}
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>
                  Number of Openings *
                </label>

                <input
                  style={inputStyle}
                  type="number"
                  name="openings"
                  min="1"
                  step="1"
                  value={form.openings}
                  onChange={handleChange}
                  required
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Closing Date</label>

                <input
                  style={inputStyle}
                  type="date"
                  name="closing_date"
                  value={form.closing_date}
                  onChange={handleChange}
                />
              </div>

              <div style={fieldStyle}>
                <label style={labelStyle}>Job Status</label>

                <select
                  style={inputStyle}
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Active">Active</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div
                style={{
                  ...fieldStyle,
                  gridColumn: "1 / -1",
                }}
              >
                <label style={labelStyle}>
                  Job Description
                </label>

                <textarea
                  style={{
                    ...inputStyle,
                    minHeight: "100px",
                    resize: "vertical",
                  }}
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter job description..."
                />
              </div>

              <div
                style={{
                  ...fieldStyle,
                  gridColumn: "1 / -1",
                }}
              >
                <label style={labelStyle}>
                  Requirements
                </label>

                <textarea
                  style={{
                    ...inputStyle,
                    minHeight: "100px",
                    resize: "vertical",
                  }}
                  name="requirements"
                  value={form.requirements}
                  onChange={handleChange}
                  placeholder="Enter job requirements..."
                />
              </div>

            </div>

            {/* FORM ACTIONS */}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "12px",
                marginTop: "25px",
              }}
            >
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                style={{
                  padding: "11px 20px",
                  border: "1px solid #d1d5db",
                  borderRadius: "7px",
                  background: "#ffffff",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                style={{
                  padding: "11px 22px",
                  border: "none",
                  borderRadius: "7px",
                  background: "#4f46e5",
                  color: "#ffffff",
                  cursor: saving ? "not-allowed" : "pointer",
                  opacity: saving ? 0.7 : 1,
                }}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Update Job"
                    : "Save Job"}
              </button>
            </div>

          </form>
        </div>
      )}

      {/* VIEW JOB MODAL */}

      {viewModalOpen && selectedJob && (
        <div
          style={modalOverlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setViewModalOpen(false);
            }
          }}
        >
          <div style={modalContent}>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h2>Job Details</h2>

              <button
                type="button"
                onClick={() => setViewModalOpen(false)}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "25px",
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            </div>

            <h3>{selectedJob.job_title}</h3>

            <p>
              <strong>Department:</strong>{" "}
              {selectedJob.department}
            </p>

            <p>
              <strong>Location:</strong>{" "}
              {selectedJob.location}
            </p>

            <p>
              <strong>Employment Type:</strong>{" "}
              {selectedJob.employment_type}
            </p>

            <p>
              <strong>Experience:</strong>{" "}
              {selectedJob.experience || "-"}
            </p>

            <p>
              <strong>Salary Range:</strong>{" "}
              {selectedJob.salary_range || "-"}
            </p>

            <p>
              <strong>Openings:</strong>{" "}
              {selectedJob.openings}
            </p>

            <p>
              <strong>Status:</strong>{" "}
              {selectedJob.status}
            </p>

            <p>
              <strong>Posted Date:</strong>{" "}
              {selectedJob.posted_date || "-"}
            </p>

            <p>
              <strong>Closing Date:</strong>{" "}
              {selectedJob.closing_date || "-"}
            </p>

            <div>
              <strong>Job Description</strong>
              <p>{selectedJob.description || "-"}</p>
            </div>

            <div>
              <strong>Requirements</strong>
              <p>{selectedJob.requirements || "-"}</p>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
