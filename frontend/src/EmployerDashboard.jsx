
import { useEffect, useState } from "react";

const JOB_API = "http://localhost:5000/api/jobs";
const APPLICATION_API = "http://localhost:5000/api/applications";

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

function RecuriterDashboard({ onBack }) {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);

  const [showForm, setShowForm] = useState(false);
  const [showApplications, setShowApplications] = useState(false);

  const [loading, setLoading] = useState(false);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    company: "",
    description: "",
    category: "IT & Technology",
    location: "",
    jobType: "Part-time",
    salary: "",
  });

  const token = localStorage.getItem("token");

  // Load employer's jobs
  const loadJobs = async () => {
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
    }
  };

  // Load applications received by employer
  const loadApplications = async () => {
    setApplicationsLoading(true);

    try {
      const response = await fetch(
        `${APPLICATION_API}/received`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load applications."
        );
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
      setError("Please log in again. Authentication token not found.");
      return;
    }

    loadJobs();
    loadApplications();
  }, []);

  // Form input handling
  const handleChange = (event) => {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  };

  // Post a new job
  const handlePostJob = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(JOB_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to post job.");
      }

      setMessage("Your job has been posted successfully!");

      setForm({
        title: "",
        company: "",
        description: "",
        category: "IT & Technology",
        location: "",
        jobType: "Part-time",
        salary: "",
      });

      setShowForm(false);

      await loadJobs();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Accept or reject an application
  const updateApplicationStatus = async (applicationId, status) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${status.toLowerCase()} this application?`
    );

    if (!confirmed) return;

    setUpdatingId(applicationId);
    setError("");
    setMessage("");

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

      setMessage(
        `Application ${status.toLowerCase()} successfully!`
      );

      await loadApplications();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId("");
    }
  };

  const pendingApplications = applications.filter(
    (application) => application.status === "Pending"
  );

  const acceptedApplications = applications.filter(
    (application) => application.status === "Accepted"
  );

  const rejectedApplications = applications.filter(
    (application) => application.status === "Rejected"
  );

  return (
    <div className="Recuriter-dashboard">

      {/* HEADER */}
      <header className="dashboard-header">
        <div className="dashboard-brand">
          <span className="dashboard-brand-icon">P</span>
          PART TIME <strong>HUB</strong>
        </div>

        <button
          className="dashboard-back"
          onClick={onBack}
        >
          ← Back to Homepage
        </button>
      </header>

      <div className="dashboard-content">

        {/* WELCOME SECTION */}
        <div className="dashboard-welcome">
          <div>
            <span className="dashboard-label">
              Recuriter WORKSPACE
            </span>

            <h1>Recuriter Dashboard</h1>

            <p>
              Manage your job opportunities and connect with talent.
            </p>
          </div>

          <button
            className="dashboard-post-button"
            onClick={() => {
              setShowForm(!showForm);
              setError("");
              setMessage("");
            }}
          >
            {showForm ? "Close Form" : "+ Post a Job"}
          </button>
        </div>

        {/* STATISTICS */}
        <div className="dashboard-stats">

          <div className="dashboard-stat-card">
            <span>📋</span>
            <div>
              <strong>{jobs.length}</strong>
              <p>Total Jobs Posted</p>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <span>🟢</span>
            <div>
              <strong>
                {jobs.filter(
                  (job) => job.status === "Open"
                ).length}
              </strong>
              <p>Active Jobs</p>
            </div>
          </div>

          <div
            className="dashboard-stat-card"
            onClick={() => setShowApplications(true)}
            style={{ cursor: "pointer" }}
          >
            <span>🤝</span>
            <div>
              <strong>{applications.length}</strong>
              <p>Total Applications</p>
            </div>
          </div>

        </div>

        {/* APPLICATION SUMMARY */}
        <div className="dashboard-stats">

          <div className="dashboard-stat-card">
            <span>🟡</span>
            <div>
              <strong>{pendingApplications.length}</strong>
              <p>Pending Applications</p>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <span>✅</span>
            <div>
              <strong>{acceptedApplications.length}</strong>
              <p>Accepted Applications</p>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <span>❌</span>
            <div>
              <strong>{rejectedApplications.length}</strong>
              <p>Rejected Applications</p>
            </div>
          </div>

        </div>

        {/* SUCCESS AND ERROR MESSAGES */}
        {message && (
          <div className="dashboard-success">
            {message}
          </div>
        )}

        {error && (
          <div className="dashboard-error">
            {error}
          </div>
        )}

        {/* POST JOB FORM */}
        {showForm && (
          <section className="dashboard-form-card">

            <h2>Post a New Job</h2>

            <p>
              Enter the details of the opportunity you want to offer.
            </p>

            <form onSubmit={handlePostJob}>

              <div className="dashboard-form-grid">

                <div>
                  <label>Job Title *</label>

                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Example: Web Developer Intern"
                    required
                  />
                </div>

                <div>
                  <label>Company Name *</label>

                  <input
                    name="company"
                    value={form.company}
                    onChange={handleChange}
                    placeholder="Enter company name"
                    required
                  />
                </div>

                <div>
                  <label>Job Category *</label>

                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    required
                  >
                    {jobCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Location *</label>

                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    placeholder="Example: Bengaluru / Remote"
                    required
                  />
                </div>

                <div>
                  <label>Job Type</label>

                  <select
                    name="jobType"
                    value={form.jobType}
                    onChange={handleChange}
                  >
                    <option>Part-time</option>
                    <option>Internship</option>
                    <option>Remote</option>
                    <option>Temporary</option>
                  </select>
                </div>

                <div>
                  <label>Salary / Payment</label>

                  <input
                    name="salary"
                    value={form.salary}
                    onChange={handleChange}
                    placeholder="Example: ₹10,000 per month"
                  />
                </div>

              </div>

              <div className="dashboard-description">

                <label>Job Description *</label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe the responsibilities, skills and requirements..."
                  rows="5"
                  required
                />

              </div>

              <button
                className="dashboard-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? "Publishing..." : "Publish Job →"}
              </button>

            </form>
          </section>
        )}

        {/* APPLICATION MANAGEMENT */}
        <section className="dashboard-jobs-section">

          <div className="dashboard-jobs-heading">

            <div>
              <h2>Student Applications</h2>

              <p>
                View and manage applications received for your jobs.
              </p>
            </div>

            <button
              onClick={loadApplications}
              disabled={applicationsLoading}
            >
              {applicationsLoading ? "Loading..." : "↻ Refresh"}
            </button>

          </div>

          {applicationsLoading ? (
            <div className="dashboard-empty">
              Loading applications...
            </div>
          ) : applications.length === 0 ? (

            <div className="dashboard-empty">

              <span>📭</span>

              <h3>No applications received yet</h3>

              <p>
                When students apply for your jobs,
                their applications will appear here.
              </p>

            </div>

          ) : (

            <div className="dashboard-job-list">

              {applications.map((application) => (

                <article
                  className="dashboard-job-card"
                  key={application._id}
                  style={{
                    display: "block",
                    marginBottom: "20px",
                  }}
                >

                  <div>

                    <span className="dashboard-job-category">
                      {application.job?.category || "Job Application"}
                    </span>

                    <h3>
                      {application.applicantName ||
                        application.student?.name ||
                        "Student"}
                    </h3>

                    <p>
                      Applied for:{" "}
                      <strong>
                        {application.job?.title || "Job unavailable"}
                      </strong>
                    </p>

                    <p>
                      Company:{" "}
                      {application.job?.company || "N/A"}
                    </p>

                    <p>
                      Email:{" "}
                      {application.email ||
                        application.student?.email ||
                        "N/A"}
                    </p>

                    <p>
                      Phone:{" "}
                      {application.phone ||
                        application.student?.phone ||
                        "N/A"}
                    </p>

                    {application.college && (
                      <p>College: {application.college}</p>
                    )}

                    {application.education && (
                      <p>Education: {application.education}</p>
                    )}

                    <p>
                      Skills: {application.skills || "N/A"}
                    </p>

                    {application.experience && (
                      <p>
                        Experience: {application.experience}
                      </p>
                    )}

                    {application.introduction && (
                      <p>
                        Introduction: {application.introduction}
                      </p>
                    )}

                    {application.resume && (
                      <p>
                        Resume:{" "}
                        <a
                          href={application.resume}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View Resume
                        </a>
                      </p>
                    )}

                    <p>
                      Applied on:{" "}
                      {application.createdAt
                        ? new Date(
                            application.createdAt
                          ).toLocaleDateString()
                        : "N/A"}
                    </p>

                  </div>

                  <div
                    className="dashboard-job-status"
                    style={{ marginTop: "15px" }}
                  >

                    <span>
                      Status: {application.status}
                    </span>

                  </div>

                  {application.status === "Pending" && (

                    <div
                      style={{
                        display: "flex",
                        gap: "12px",
                        marginTop: "15px",
                        flexWrap: "wrap",
                      }}
                    >

                      <button
                        className="dashboard-submit"
                        disabled={updatingId === application._id}
                        onClick={() =>
                          updateApplicationStatus(
                            application._id,
                            "Accepted"
                          )
                        }
                      >
                        {updatingId === application._id
                          ? "Updating..."
                          : "✓ Accept Application"}
                      </button>

                      <button
                        disabled={updatingId === application._id}
                        onClick={() =>
                          updateApplicationStatus(
                            application._id,
                            "Rejected"
                          )
                        }
                      >
                        ✕ Reject Application
                      </button>

                    </div>

                  )}

                </article>

              ))}

            </div>

          )}

        </section>

        {/* RECURITER JOB LISTINGS */}
        <section className="dashboard-jobs-section">

          <div className="dashboard-jobs-heading">

            <div>
              <h2>Your Job Listings</h2>

              <p>
                All the opportunities posted by your account.
              </p>
            </div>

            <button onClick={loadJobs}>
              ↻ Refresh
            </button>

          </div>

          {jobs.length === 0 ? (

            <div className="dashboard-empty">

              <span>📭</span>

              <h3>No jobs posted yet</h3>

              <p>
                Create your first job listing to start connecting with candidates.
              </p>

              <button onClick={() => setShowForm(true)}>
                + Post Your First Job
              </button>

            </div>

          ) : (

            <div className="dashboard-job-list">

              {jobs.map((job) => (

                <article
                  className="dashboard-job-card"
                  key={job._id}
                >

                  <div>

                    <span className="dashboard-job-category">
                      {job.category}
                    </span>

                    <h3>{job.title}</h3>

                    <p>
                      {job.company} · {job.location}
                    </p>

                    <span className="dashboard-job-salary">
                      {job.salary || "Salary not specified"}
                    </span>

                  </div>

                  <div className="dashboard-job-status">

                    <span>{job.status}</span>

                    <small>{job.jobType}</small>

                  </div>

                </article>

              ))}

            </div>

          )}

        </section>

      </div>
    </div>
  );
}

export default RecuriterDashboard;
