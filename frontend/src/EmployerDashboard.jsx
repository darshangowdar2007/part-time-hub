import { useEffect, useMemo, useState } from "react";
import { API_BASE } from "./config";
import "./StudentDashboard.css";

const JOB_API = `${API_BASE}/jobs`;
const APPLICATION_API = `${API_BASE}/applications`;

const jobCategories = [
  "IT & Technology",
  "Teaching & Tutoring",
  "Office & Administration",
  "Design & Creativity",
  "Sales & Marketing",
  "Food & Catering",
  "Retail & Shopping",
  "Delivery & Logistics",
];

const jobTypes = ["Part-time", "Internship", "Remote", "Temporary"];

const navigation = [
  { label: "Overview", icon: "▦" },
  { label: "Post a Job", icon: "＋" },
  { label: "My Job Listings", icon: "▤" },
  { label: "Applications", icon: "🤝" },
];

const emptyJobForm = {
  title: "",
  company: "",
  description: "",
  category: "IT & Technology",
  location: "",
  jobType: "Part-time",
  salary: "",
  status: "Open",
};

function getInitials(name = "Employer") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function EmployerDashboard({ user, onBack, onLogout }) {
  const token = localStorage.getItem("token");

  const [activePage, setActivePage] = useState("Overview");
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);

  const [loading, setLoading] = useState(false);
  const [jobsLoading, setJobsLoading] = useState(() => Boolean(token));
  const [applicationsLoading, setApplicationsLoading] = useState(() =>
    Boolean(token)
  );
  const [updatingId, setUpdatingId] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const [notice, setNotice] = useState("");
  const [error, setError] = useState(() =>
    token ? "" : "Please log in again. Authentication token not found."
  );

  const [editingJobId, setEditingJobId] = useState(null);
  const [form, setForm] = useState(emptyJobForm);

  // Job search & filters
  const [jobSearch, setJobSearch] = useState("");
  const [jobCategoryFilter, setJobCategoryFilter] = useState("All Categories");
  const [jobTypeFilter, setJobTypeFilter] = useState("All Types");
  const [jobStatusFilter, setJobStatusFilter] = useState("All");

  // Application search & filters
  const [appSearch, setAppSearch] = useState("");
  const [appStatusFilter, setAppStatusFilter] = useState("All");

  const firstName = (user?.name || "Employer").split(" ")[0];

  const loadJobs = async () => {
    setJobsLoading(true);
    try {
      const response = await fetch(`${JOB_API}/mine`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load jobs.");
      }

      setJobs(data.jobs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setJobsLoading(false);
    }
  };

  const loadApplications = async () => {
    setApplicationsLoading(true);
    try {
      const response = await fetch(`${APPLICATION_API}/received`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load applications.");
      }

      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setApplicationsLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;

    Promise.all([
      fetch(`${JOB_API}/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Unable to load jobs.");
        return data.jobs || [];
      }),
      fetch(`${APPLICATION_API}/received`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then(async (res) => {
        const data = await res.json();
        if (!res.ok)
          throw new Error(data.message || "Unable to load applications.");
        return data.applications || [];
      }),
    ])
      .then(([loadedJobs, loadedApps]) => {
        if (active) {
          setJobs(loadedJobs);
          setApplications(loadedApps);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) {
          setJobsLoading(false);
          setApplicationsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const startCreateJob = () => {
    setEditingJobId(null);
    setForm(emptyJobForm);
    setError("");
    setNotice("");
    setActivePage("Post a Job");
  };

  const startEditJob = (job) => {
    setEditingJobId(job._id);
    setForm({
      title: job.title || "",
      company: job.company || "",
      description: job.description || "",
      category: job.category || "IT & Technology",
      location: job.location || "",
      jobType: job.jobType || "Part-time",
      salary: job.salary === "Not specified" ? "" : job.salary || "",
      status: job.status || "Open",
    });
    setError("");
    setNotice("");
    setActivePage("Post a Job");
  };

  const cancelEdit = () => {
    setEditingJobId(null);
    setForm(emptyJobForm);
    setActivePage("My Job Listings");
  };

  const handleSaveJob = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");

    const isEditing = Boolean(editingJobId);
    const url = isEditing ? `${JOB_API}/${editingJobId}` : JOB_API;
    const method = isEditing ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            (isEditing ? "Unable to update job." : "Unable to post job.")
        );
      }

      setNotice(
        isEditing
          ? "Job listing updated successfully!"
          : "Your job has been published successfully!"
      );

      setEditingJobId(null);
      setForm(emptyJobForm);
      setActivePage("My Job Listings");
      await loadJobs();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteJob = async (job) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${job.title}"? This will also remove any applications for this listing.`
    );
    if (!confirmed) return;

    setDeletingId(job._id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(`${JOB_API}/${job._id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete job.");
      }

      setNotice("Job listing deleted successfully.");
      await Promise.all([loadJobs(), loadApplications()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId("");
    }
  };

  const updateApplicationStatus = async (applicationId, status) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${status.toLowerCase()} this application?`
    );
    if (!confirmed) return;

    setUpdatingId(applicationId);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${APPLICATION_API}/${applicationId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update application status."
        );
      }

      setNotice(`Application ${status.toLowerCase()} successfully!`);
      await loadApplications();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId("");
    }
  };

  const openJobsCount = useMemo(
    () => jobs.filter((job) => job.status === "Open").length,
    [jobs]
  );

  const pendingApplications = useMemo(
    () => applications.filter((app) => app.status === "Pending"),
    [applications]
  );

  const acceptedApplications = useMemo(
    () => applications.filter((app) => app.status === "Accepted"),
    [applications]
  );

  const rejectedApplications = useMemo(
    () => applications.filter((app) => app.status === "Rejected"),
    [applications]
  );

  const filteredJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    return jobs.filter((job) => {
      const matchesSearch =
        !q ||
        [job.title, job.company, job.location, job.category, job.description]
          .join(" ")
          .toLowerCase()
          .includes(q);
      const matchesCategory =
        jobCategoryFilter === "All Categories" ||
        job.category === jobCategoryFilter;
      const matchesType =
        jobTypeFilter === "All Types" || job.jobType === jobTypeFilter;
      const matchesStatus =
        jobStatusFilter === "All" || job.status === jobStatusFilter;
      return matchesSearch && matchesCategory && matchesType && matchesStatus;
    });
  }, [jobs, jobSearch, jobCategoryFilter, jobTypeFilter, jobStatusFilter]);

  const filteredApplications = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return applications.filter((app) => {
      const matchesStatus =
        appStatusFilter === "All" || app.status === appStatusFilter;
      const matchesSearch =
        !q ||
        [
          app.applicantName,
          app.student?.name,
          app.job?.title,
          app.job?.company,
          app.skills,
          app.email,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [applications, appSearch, appStatusFilter]);

  const changePage = (page) => {
    setError("");
    setNotice("");
    if (page === "Post a Job" && activePage !== "Post a Job") {
      setEditingJobId(null);
      setForm(emptyJobForm);
    }
    setActivePage(page);
  };

  function renderJobCard(job) {
    const isOpen = job.status === "Open";

    return (
      <article className="pth-job-card" key={job._id}>
        <div className="pth-job-card-top">
          <div className="pth-company-logo">{getInitials(job.company)}</div>

          <span
            className={`pth-job-status-badge ${isOpen ? "open" : "closed"}`}
          >
            {job.status}
          </span>
        </div>

        <div className="pth-job-card-content">
          <span className="pth-job-category">{job.category}</span>

          <h3>{job.title}</h3>
          <p className="pth-company-name">{job.company}</p>

          <div className="pth-job-meta">
            <span>⌖ {job.location}</span>
            <span>◷ {job.jobType || "Part-time"}</span>
          </div>

          <div className="pth-job-card-bottom">
            <div className="pth-salary">
              <strong>{job.salary || "Not specified"}</strong>
              <small>Compensation</small>
            </div>

            <div className="pth-job-actions-row">
              <button
                type="button"
                className="pth-edit-button"
                onClick={() => startEditJob(job)}
              >
                Edit
              </button>

              <button
                type="button"
                className="pth-danger-button"
                disabled={deletingId === job._id}
                onClick={() => handleDeleteJob(job)}
              >
                {deletingId === job._id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  function renderOverview() {
    return (
      <>
        <section className="pth-welcome-banner pth-employer-banner">
          <div className="pth-welcome-text">
            <span className="pth-eyebrow">EMPLOYER WORKSPACE</span>
            <h1>
              Welcome back, {firstName}! <span>✦</span>
            </h1>
            <p>
              Publish part-time opportunities, update listings anytime, and
              review qualified student applications in one place.
            </p>

            <button
              type="button"
              className="pth-banner-button"
              onClick={startCreateJob}
            >
              + Post a New Job <span>→</span>
            </button>
          </div>

          <div className="pth-banner-art" aria-hidden="true">
            <div className="pth-art-circle pth-art-circle-one"></div>
            <div className="pth-art-circle pth-art-circle-two"></div>
            <div className="pth-art-card">
              <span className="pth-art-icon">✦</span>
              <strong>Hire smart talent</strong>
              <small>Manage jobs &amp; applicants</small>
            </div>
          </div>
        </section>

        <section className="pth-stats-grid">
          <div
            className="pth-stat-card"
            style={{ cursor: "pointer" }}
            onClick={() => changePage("My Job Listings")}
          >
            <div className="pth-stat-icon blue">▤</div>
            <div>
              <p>Total Jobs Posted</p>
              <h2>{jobs.length}</h2>
              <small>All listings created</small>
            </div>
          </div>

          <div
            className="pth-stat-card"
            style={{ cursor: "pointer" }}
            onClick={() => {
              setJobStatusFilter("Open");
              changePage("My Job Listings");
            }}
          >
            <div className="pth-stat-icon green">✓</div>
            <div>
              <p>Active Open Jobs</p>
              <h2>{openJobsCount}</h2>
              <small>Currently accepting applicants</small>
            </div>
          </div>

          <div
            className="pth-stat-card"
            style={{ cursor: "pointer" }}
            onClick={() => {
              setAppStatusFilter("All");
              changePage("Applications");
            }}
          >
            <div className="pth-stat-icon purple">🤝</div>
            <div>
              <p>Total Applications</p>
              <h2>{applications.length}</h2>
              <small>Candidates interested</small>
            </div>
          </div>

          <div
            className="pth-stat-card"
            style={{ cursor: "pointer" }}
            onClick={() => {
              setAppStatusFilter("Pending");
              changePage("Applications");
            }}
          >
            <div className="pth-stat-icon orange">◷</div>
            <div>
              <p>Pending Review</p>
              <h2>{pendingApplications.length}</h2>
              <small>Awaiting your decision</small>
            </div>
          </div>
        </section>

        <section className="pth-section">
          <div className="pth-section-heading">
            <div>
              <span className="pth-eyebrow">YOUR ACTIVE POSTINGS</span>
              <h2>Recent job listings</h2>
              <p>Edit, close, or remove your posted opportunities anytime.</p>
            </div>

            <button
              type="button"
              className="pth-text-button"
              onClick={() => changePage("My Job Listings")}
            >
              Manage all jobs →
            </button>
          </div>

          {jobsLoading ? (
            <div className="pth-state-card">
              <div className="pth-loader"></div>
              <p>Loading your job listings...</p>
            </div>
          ) : jobs.length === 0 ? (
            <div className="pth-state-card">
              <div className="pth-state-icon">▤</div>
              <h3>No jobs posted yet</h3>
              <p>
                Create your first job listing to start connecting with talented
                candidates.
              </p>
              <button
                type="button"
                className="pth-primary-button"
                onClick={startCreateJob}
              >
                + Post Your First Job
              </button>
            </div>
          ) : (
            <div className="pth-job-grid">
              {jobs.slice(0, 3).map(renderJobCard)}
            </div>
          )}
        </section>

        <section className="pth-bottom-promo">
          <div>
            <span className="pth-eyebrow">CANDIDATE PIPELINE</span>
            <h2>Review incoming student applications</h2>
            <p>
              {pendingApplications.length > 0
                ? `You have ${pendingApplications.length} pending application${pendingApplications.length === 1 ? "" : "s"} waiting for review.`
                : "Keep track of accepted, pending, and rejected candidates."}
            </p>
          </div>

          <button
            type="button"
            className="pth-primary-button"
            onClick={() => changePage("Applications")}
          >
            View applications →
          </button>
        </section>
      </>
    );
  }

  function renderJobForm() {
    const isEditing = Boolean(editingJobId);

    return (
      <section className="pth-section">
        <div className="pth-section-heading">
          <div>
            <span className="pth-eyebrow">
              {isEditing ? "UPDATE LISTING" : "CREATE OPPORTUNITY"}
            </span>
            <h2>{isEditing ? "Update Job Listing" : "Post a New Job"}</h2>
            <p>
              {isEditing
                ? "Modify the job details or toggle its status between Open and Closed."
                : "Enter the details of the part-time opportunity you want to offer."}
            </p>
          </div>

          {isEditing && (
            <button
              type="button"
              className="pth-secondary-button"
              onClick={cancelEdit}
            >
              Cancel Edit
            </button>
          )}
        </div>

        <form className="pth-card-panel" onSubmit={handleSaveJob}>
          <div className="pth-form-grid">
            <div className="pth-field">
              <label htmlFor="jobTitle">Job Title *</label>
              <input
                id="jobTitle"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Example: Web Developer Intern"
                required
              />
            </div>

            <div className="pth-field">
              <label htmlFor="jobCompany">Company Name *</label>
              <input
                id="jobCompany"
                name="company"
                value={form.company}
                onChange={handleChange}
                placeholder="Enter company name"
                required
              />
            </div>

            <div className="pth-field">
              <label htmlFor="jobCategory">Job Category *</label>
              <select
                id="jobCategory"
                name="category"
                value={form.category}
                onChange={handleChange}
                required
              >
                {jobCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="pth-field">
              <label htmlFor="jobLocation">Location *</label>
              <input
                id="jobLocation"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="Example: Bengaluru / Remote"
                required
              />
            </div>

            <div className="pth-field">
              <label htmlFor="jobType">Job Type</label>
              <select
                id="jobType"
                name="jobType"
                value={form.jobType}
                onChange={handleChange}
              >
                {jobTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="pth-field">
              <label htmlFor="jobSalary">Salary / Payment</label>
              <input
                id="jobSalary"
                name="salary"
                value={form.salary}
                onChange={handleChange}
                placeholder="Example: ₹10,000 / month"
              />
            </div>

            {isEditing && (
              <div className="pth-field">
                <label htmlFor="jobStatus">Listing Status</label>
                <select
                  id="jobStatus"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Open">Open</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            )}

            <div className="pth-field pth-field-full">
              <label htmlFor="jobDescription">Job Description *</label>
              <textarea
                id="jobDescription"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe responsibilities, working hours, skills, and requirements..."
                rows="5"
                required
              />
            </div>
          </div>

          <div className="pth-modal-actions">
            {isEditing && (
              <button
                type="button"
                className="pth-secondary-button"
                onClick={cancelEdit}
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              className="pth-primary-button"
              disabled={loading}
            >
              {loading
                ? isEditing
                  ? "Saving Changes..."
                  : "Publishing..."
                : isEditing
                  ? "Save Job Changes →"
                  : "Publish Job →"}
            </button>
          </div>
        </form>
      </section>
    );
  }

  function renderJobListings() {
    return (
      <section className="pth-section">
        <div className="pth-section-heading">
          <div>
            <span className="pth-eyebrow">MANAGE POSTINGS</span>
            <h2>My job listings</h2>
            <p>Search, edit, or delete opportunities posted by your account.</p>
          </div>

          <div className="pth-job-actions-row">
            <span className="pth-result-count">
              {filteredJobs.length} of {jobs.length} jobs
            </span>
            <button
              type="button"
              className="pth-primary-button"
              onClick={startCreateJob}
            >
              + Post Job
            </button>
          </div>
        </div>

        <div className="pth-search-panel">
          <div className="pth-search-box">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search your jobs by title, company, or location..."
              value={jobSearch}
              onChange={(e) => setJobSearch(e.target.value)}
            />
            {jobSearch && (
              <button type="button" onClick={() => setJobSearch("")}>
                ✕
              </button>
            )}
          </div>

          <div className="pth-filter-row">
            <div className="pth-filter-control">
              <label>Category</label>
              <select
                value={jobCategoryFilter}
                onChange={(e) => setJobCategoryFilter(e.target.value)}
              >
                <option value="All Categories">All Categories</option>
                {jobCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="pth-filter-control">
              <label>Job Type</label>
              <select
                value={jobTypeFilter}
                onChange={(e) => setJobTypeFilter(e.target.value)}
              >
                <option value="All Types">All Types</option>
                {jobTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="pth-filter-control">
              <label>Status</label>
              <select
                value={jobStatusFilter}
                onChange={(e) => setJobStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Open">Open</option>
                <option value="Closed">Closed</option>
              </select>
            </div>

            <button
              type="button"
              className="pth-clear-filters-btn"
              onClick={() => {
                setJobSearch("");
                setJobCategoryFilter("All Categories");
                setJobTypeFilter("All Types");
                setJobStatusFilter("All");
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>

        {jobsLoading ? (
          <div className="pth-state-card">
            <div className="pth-loader"></div>
            <p>Loading your job listings...</p>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="pth-state-card">
            <div className="pth-state-icon">▤</div>
            <h3>
              {jobs.length === 0
                ? "No jobs posted yet"
                : "No matching job listings"}
            </h3>
            <p>
              {jobs.length === 0
                ? "Publish your first part-time job to start receiving student applications."
                : "Try clearing or adjusting your search filters."}
            </p>
            {jobs.length === 0 ? (
              <button
                type="button"
                className="pth-primary-button"
                onClick={startCreateJob}
              >
                + Post Your First Job
              </button>
            ) : (
              <button
                type="button"
                className="pth-secondary-button"
                onClick={() => {
                  setJobSearch("");
                  setJobCategoryFilter("All Categories");
                  setJobTypeFilter("All Types");
                  setJobStatusFilter("All");
                }}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="pth-job-grid">{filteredJobs.map(renderJobCard)}</div>
        )}
      </section>
    );
  }

  function renderApplications() {
    return (
      <section className="pth-section">
        <div className="pth-section-heading">
          <div>
            <span className="pth-eyebrow">CANDIDATE APPLICATIONS</span>
            <h2>Student applications</h2>
            <p>View, filter, and respond to applications for your posted jobs.</p>
          </div>

          <button
            type="button"
            className="pth-secondary-button"
            onClick={loadApplications}
            disabled={applicationsLoading}
          >
            {applicationsLoading ? "Loading..." : "↻ Refresh"}
          </button>
        </div>

        <div className="pth-application-summary">
          <div>
            <span>Total Received</span>
            <strong>{applications.length}</strong>
          </div>
          <div>
            <span>Pending</span>
            <strong>{pendingApplications.length}</strong>
          </div>
          <div>
            <span>Accepted</span>
            <strong>{acceptedApplications.length}</strong>
          </div>
          <div>
            <span>Rejected</span>
            <strong>{rejectedApplications.length}</strong>
          </div>
        </div>

        <div className="pth-search-panel">
          <div className="pth-search-box">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search applicants by name, job title, skills, or email..."
              value={appSearch}
              onChange={(e) => setAppSearch(e.target.value)}
            />
            {appSearch && (
              <button type="button" onClick={() => setAppSearch("")}>
                ✕
              </button>
            )}
          </div>

          <div className="pth-category-list" style={{ marginBottom: 0 }}>
            {["All", "Pending", "Accepted", "Rejected"].map((status) => (
              <button
                key={status}
                type="button"
                className={appStatusFilter === status ? "active" : ""}
                onClick={() => setAppStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {applicationsLoading ? (
          <div className="pth-state-card">
            <div className="pth-loader"></div>
            <p>Loading applications...</p>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="pth-state-card">
            <div className="pth-state-icon">🤝</div>
            <h3>
              {applications.length === 0
                ? "No applications received yet"
                : "No applications match your filter"}
            </h3>
            <p>
              {applications.length === 0
                ? "When students apply for your jobs, their applications will appear here."
                : "Try selecting another status tab or clearing the search box."}
            </p>
          </div>
        ) : (
          <div className="pth-application-list">
            {filteredApplications.map((application) => {
              const status = (application.status || "Pending").toLowerCase();

              return (
                <article
                  className="pth-employer-app-card"
                  key={application._id}
                >
                  <div className="pth-employer-app-header">
                    <div>
                      <span className="pth-job-category">
                        {application.job?.category || "Job Application"}
                      </span>
                      <h3>
                        {application.applicantName ||
                          application.student?.name ||
                          "Student"}
                      </h3>
                      <p>
                        Applied for{" "}
                        <strong>
                          {application.job?.title || "Job listing"}
                        </strong>{" "}
                        · {application.job?.company || "Company"}
                      </p>
                    </div>

                    <span className={`pth-status-badge ${status}`}>
                      <span className="pth-status-dot"></span>
                      {application.status}
                    </span>
                  </div>

                  <div className="pth-employer-app-grid">
                    <p>
                      <strong>Email:</strong>{" "}
                      {application.email || application.student?.email || "N/A"}
                    </p>
                    <p>
                      <strong>Phone:</strong>{" "}
                      {application.phone || application.student?.phone || "N/A"}
                    </p>
                    {application.college && (
                      <p>
                        <strong>College:</strong> {application.college}
                      </p>
                    )}
                    {application.education && (
                      <p>
                        <strong>Education:</strong> {application.education}
                      </p>
                    )}
                    <p className="pth-employer-app-full">
                      <strong>Skills:</strong> {application.skills || "N/A"}
                    </p>
                    {application.experience && (
                      <p className="pth-employer-app-full">
                        <strong>Experience:</strong> {application.experience}
                      </p>
                    )}
                    {application.introduction && (
                      <p className="pth-employer-app-full">
                        <strong>Introduction:</strong> {application.introduction}
                      </p>
                    )}
                    <p>
                      <strong>Applied on:</strong>{" "}
                      {application.createdAt
                        ? new Date(application.createdAt).toLocaleDateString()
                        : "N/A"}
                    </p>
                  </div>

                  {application.status === "Pending" && (
                    <div className="pth-job-actions-row">
                      <button
                        type="button"
                        className="pth-primary-button"
                        disabled={updatingId === application._id}
                        onClick={() =>
                          updateApplicationStatus(application._id, "Accepted")
                        }
                      >
                        {updatingId === application._id
                          ? "Updating..."
                          : "✓ Accept Application"}
                      </button>

                      <button
                        type="button"
                        className="pth-danger-button"
                        disabled={updatingId === application._id}
                        onClick={() =>
                          updateApplicationStatus(application._id, "Rejected")
                        }
                      >
                        ✕ Reject Application
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="pth-dashboard">
      <aside className="pth-sidebar">
        <div className="pth-brand">
          <div className="pth-brand-symbol">P</div>
          <div className="pth-brand-name">
            <strong>PART TIME HUB</strong>
            <span>EMPLOYER PORTAL</span>
          </div>
        </div>

        <div className="pth-sidebar-label">WORKSPACE</div>

        <nav className="pth-navigation">
          {navigation.map((item) => (
            <button
              type="button"
              key={item.label}
              className={`pth-nav-item ${
                activePage === item.label ? "active" : ""
              }`}
              onClick={() => changePage(item.label)}
            >
              <span className="pth-nav-icon">{item.icon}</span>
              <span>
                {item.label === "Post a Job" && editingJobId
                  ? "Edit Job"
                  : item.label}
              </span>
              {activePage === item.label && (
                <span className="pth-nav-indicator"></span>
              )}
            </button>
          ))}
        </nav>

        <div className="pth-sidebar-bottom">
          <div className="pth-help-card">
            <div className="pth-help-icon">✦</div>
            <strong>Hire with ease</strong>
            <p>Keep job listings updated to attract the right candidates.</p>
            <button type="button" onClick={startCreateJob}>
              + Post a new job →
            </button>
          </div>

          {onBack && (
            <button
              type="button"
              className="pth-side-link"
              onClick={onBack}
            >
              ← Back to Homepage
            </button>
          )}

          {onLogout && (
            <button
              type="button"
              className="pth-logout-button"
              onClick={onLogout}
            >
              <span>↪</span> Logout
            </button>
          )}
        </div>
      </aside>

      <main className="pth-main">
        <header className="pth-topbar">
          <div className="pth-topbar-title">
            <span>Employer Workspace /</span>
            <strong>
              {activePage === "Post a Job" && editingJobId
                ? "Edit Job"
                : activePage}
            </strong>
          </div>

          <div className="pth-topbar-user">
            <div className="pth-user-text">
              <strong>{user?.name || "Employer"}</strong>
              <span>Employer</span>
            </div>
            <div className="pth-user-avatar">
              {getInitials(user?.name || "Employer")}
            </div>
          </div>
        </header>

        <div className="pth-content">
          {notice && (
            <div className="pth-notice" role="status">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice("")}>
                ✕
              </button>
            </div>
          )}

          {error && (
            <div className="pth-notice error" role="alert">
              <span>{error}</span>
              <button type="button" onClick={() => setError("")}>
                ✕
              </button>
            </div>
          )}

          {activePage === "Overview" && renderOverview()}
          {activePage === "Post a Job" && renderJobForm()}
          {activePage === "My Job Listings" && renderJobListings()}
          {activePage === "Applications" && renderApplications()}

          <footer className="pth-footer">
            <span>© {new Date().getFullYear()} PART TIME HUB</span>
            <span>Connecting employers with talented students.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default EmployerDashboard;
