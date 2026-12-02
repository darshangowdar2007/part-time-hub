import { useEffect, useMemo, useState } from "react";
import { API_BASE } from "./config";
import "./StudentDashboard.css";

const JOBS_API = `${API_BASE}/jobs`;
const APPLICATIONS_API = `${API_BASE}/applications`;
const PROFILE_API = `${API_BASE}/auth/profile`;

const categories = [
  "All Jobs",
  "IT & Technology",
  "Teaching & Tutoring",
  "Office & Administration",
  "Design & Creativity",
  "Sales & Marketing",
  "Food & Catering",
  "Retail & Shopping",
  "Delivery & Logistics",
];

const jobTypes = ["All Types", "Part-time", "Internship", "Remote", "Temporary"];

const navigation = [
  { label: "Dashboard", icon: "▦" },
  { label: "Find Jobs", icon: "⌕" },
  { label: "My Applications", icon: "▤" },
  { label: "Saved Jobs", icon: "♡" },
  { label: "My Profile", icon: "◉" },
];

const emptyApplicationForm = {
  applicantType: "Student",
  applicantName: "",
  email: "",
  phone: "",
  college: "",
  education: "",
  skills: "",
  experience: "",
  introduction: "",
};

function getJobId(job) {
  return job?._id || job?.id || "";
}

function getJobTitle(job) {
  return job?.title || job?.jobTitle || job?.position || "Untitled Job";
}

function getCompany(job) {
  return (
    job?.company ||
    job?.companyName ||
    job?.employer?.companyName ||
    job?.employer?.name ||
    "Company"
  );
}

function getLocation(job) {
  return job?.location || job?.city || "Location not specified";
}

function getSalary(job) {
  return (
    job?.salary ||
    job?.salaryRange ||
    job?.pay ||
    job?.stipend ||
    "Salary not specified"
  );
}

function getJobType(job) {
  return job?.jobType || job?.type || job?.employmentType || "Part-time";
}

function getInitials(name = "Student") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function getSavedJobs() {
  try {
    const saved = JSON.parse(localStorage.getItem("partTimeHubSavedJobs") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function StudentDashboard({ user, onBack, onLogout }) {
  const token = localStorage.getItem("token");

  const [activePage, setActivePage] = useState("Dashboard");
  const [jobs, setJobs] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState(getSavedJobs);

  const [loading, setLoading] = useState(true);
  const [applicationsLoading, setApplicationsLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Jobs");
  const [jobTypeFilter, setJobTypeFilter] = useState("All Types");
  const [locationFilter, setLocationFilter] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [selectedJob, setSelectedJob] = useState(null);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [withdrawingId, setWithdrawingId] = useState("");

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    college: user?.college || "",
    education: user?.education || "",
    skills: user?.skills || "",
    introduction: user?.introduction || "",
  });

  const [applicationForm, setApplicationForm] = useState({
    ...emptyApplicationForm,
    applicantName: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    college: user?.college || "",
    education: user?.education || "",
    skills: user?.skills || "",
  });

  const firstName = (profile.name || user?.name || "Student").split(" ")[0];

  // -------------------- API HELPER --------------------

  async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || "Something went wrong.");
    }

    return data;
  }

  // -------------------- LOAD JOBS --------------------

  async function fetchJobs() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(JOBS_API);
      const jobList = Array.isArray(data)
        ? data
        : data.jobs || data.data || [];

      setJobs(jobList);
    } catch (err) {
      setError(err.message || "Unable to load jobs.");
    } finally {
      setLoading(false);
    }
  }

  // -------------------- LOAD APPLICATIONS --------------------

  async function fetchMyApplications() {
    if (!token) return;

    setApplicationsLoading(true);

    try {
      const data = await apiRequest(`${APPLICATIONS_API}/mine`);
      setMyApplications(data.applications || data.data || []);
    } catch (err) {
      setNotice(err.message || "Unable to load your applications.");
    } finally {
      setApplicationsLoading(false);
    }
  }

  // -------------------- LOAD PROFILE --------------------

  async function fetchProfile() {
    if (!token) return;

    setProfileLoading(true);

    try {
      const data = await apiRequest(PROFILE_API);
      const profileData = data.user || data;

      setProfile((previous) => ({
        ...previous,
        ...profileData,
        name: profileData.name || previous.name,
        email: profileData.email || previous.email,
        phone: profileData.phone || "",
        college: profileData.college || "",
        education: profileData.education || "",
        skills: profileData.skills || "",
        introduction: profileData.introduction || "",
      }));
    } catch (err) {
      setNotice(err.message || "Unable to load profile.");
    } finally {
      setProfileLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      try {
        const data = await apiRequest(JOBS_API);
        const jobList = Array.isArray(data)
          ? data
          : data.jobs || data.data || [];
        if (active) setJobs(jobList);
      } catch (err) {
        if (active) setError(err.message || "Unable to load jobs.");
      } finally {
        if (active) setLoading(false);
      }

      if (!token) return;

      try {
        const appData = await apiRequest(`${APPLICATIONS_API}/mine`);
        if (active) setMyApplications(appData.applications || appData.data || []);
      } catch (err) {
        if (active)
          setNotice(err.message || "Unable to load your applications.");
      }

      try {
        const profData = await apiRequest(PROFILE_API);
        const profileData = profData.user || profData;
        if (active) {
          setProfile((previous) => ({
            ...previous,
            ...profileData,
            name: profileData.name || previous.name,
            email: profileData.email || previous.email,
            phone: profileData.phone || "",
            college: profileData.college || "",
            education: profileData.education || "",
            skills: profileData.skills || "",
            introduction: profileData.introduction || "",
          }));
        }
      } catch (err) {
        if (active) setNotice(err.message || "Unable to load profile.");
      }
    };

    loadInitialData();

    return () => {
      active = false;
    };
    // Load initial dashboard data once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -------------------- SAVED JOBS --------------------

  useEffect(() => {
    localStorage.setItem("partTimeHubSavedJobs", JSON.stringify(savedJobs));
  }, [savedJobs]);

  function isJobSaved(jobId) {
    return savedJobs.some((job) => getJobId(job) === jobId);
  }

  function toggleSavedJob(job) {
    const jobId = getJobId(job);

    if (!jobId) return;

    if (isJobSaved(jobId)) {
      setSavedJobs((previous) =>
        previous.filter((item) => getJobId(item) !== jobId)
      );
      setNotice("Job removed from Saved Jobs.");
    } else {
      setSavedJobs((previous) => [...previous, job]);
      setNotice("Job saved successfully.");
    }
  }

  // -------------------- FILTER JOBS --------------------

  const filteredJobs = useMemo(() => {
    const searchText = search.trim().toLowerCase();
    const locText = locationFilter.trim().toLowerCase();

    const matching = jobs.filter((job) => {
      const matchesSearch =
        !searchText ||
        [
          getJobTitle(job),
          getCompany(job),
          getLocation(job),
          job?.description || "",
          job?.category || "",
          getJobType(job),
        ]
          .join(" ")
          .toLowerCase()
          .includes(searchText);

      const matchesCategory =
        category === "All Jobs" ||
        (job?.category || "").toLowerCase() === category.toLowerCase();

      const matchesJobType =
        jobTypeFilter === "All Types" ||
        getJobType(job).toLowerCase() === jobTypeFilter.toLowerCase();

      const matchesLocation =
        !locText || getLocation(job).toLowerCase().includes(locText);

      return (
        matchesSearch && matchesCategory && matchesJobType && matchesLocation
      );
    });

    if (sortBy === "title") {
      return [...matching].sort((a, b) =>
        getJobTitle(a).localeCompare(getJobTitle(b))
      );
    }

    if (sortBy === "company") {
      return [...matching].sort((a, b) =>
        getCompany(a).localeCompare(getCompany(b))
      );
    }

    return matching;
  }, [jobs, search, category, jobTypeFilter, locationFilter, sortBy]);

  const displayedSavedJobs = useMemo(() => {
    return savedJobs.filter((job) =>
      jobs.length === 0 ? true : jobs.some((item) => getJobId(item) === getJobId(job))
    );
  }, [savedJobs, jobs]);

  function getApplicationForJob(jobId) {
    return myApplications.find((application) => {
      const applicationJob =
        typeof application.job === "object"
          ? application.job?._id
          : application.job;

      return applicationJob === jobId;
    });
  }

  // -------------------- APPLICATION FORM --------------------

  function handleApplicationChange(event) {
    const { name, value } = event.target;

    setApplicationForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openApplicationForm(job) {
    if (!token) {
      setNotice("Please log in again to apply for jobs.");
      return;
    }

    const jobId = getJobId(job);
    const existing = getApplicationForJob(jobId);

    if (existing) {
      if (existing.status === "Pending") {
        openEditApplicationForm(existing);
      } else {
        setNotice("You have already applied for this job.");
      }
      return;
    }

    setEditingApplication(null);
    setSelectedJob(job);

    setApplicationForm({
      ...emptyApplicationForm,
      applicantName: profile.name || user?.name || "",
      email: profile.email || user?.email || "",
      phone: profile.phone || "",
      college: profile.college || "",
      education: profile.education || "",
      skills: profile.skills || "",
      introduction: profile.introduction || "",
    });

    setShowApplicationForm(true);
  }

  function openEditApplicationForm(application) {
    if (!token) {
      setNotice("Please log in again to update your application.");
      return;
    }

    const job =
      typeof application.job === "object"
        ? application.job
        : jobs.find((item) => getJobId(item) === application.job) || {
            _id: application.job,
            title: application.jobTitle || "Job Application",
          };

    setEditingApplication(application);
    setSelectedJob(job);

    setApplicationForm({
      applicantType: application.applicantType || "Student",
      applicantName: application.applicantName || profile.name || "",
      email: application.email || profile.email || "",
      phone: application.phone || profile.phone || "",
      college: application.college || "",
      education: application.education || "",
      skills: application.skills || "",
      experience: application.experience || "",
      introduction: application.introduction || "",
    });

    setShowApplicationForm(true);
  }

  async function handleWithdrawApplication(application) {
    const confirmed = window.confirm(
      `Are you sure you want to withdraw your application for "${getJobTitle(
        typeof application.job === "object" ? application.job : {}
      )}"?`
    );

    if (!confirmed) return;

    setWithdrawingId(application._id);
    setNotice("");

    try {
      await apiRequest(`${APPLICATIONS_API}/${application._id}`, {
        method: "DELETE",
      });

      setNotice("Application withdrawn successfully.");
      await fetchMyApplications();
    } catch (err) {
      setNotice(err.message || "Unable to withdraw application.");
    } finally {
      setWithdrawingId("");
    }
  }

  async function handleApply(event) {
    event.preventDefault();

    if (!selectedJob) return;

    if (!token) {
      setNotice("Your login session has expired. Please log in again.");
      return;
    }

    if (!applicationForm.applicantName.trim() || !applicationForm.phone.trim()) {
      setNotice("Please enter your name and mobile number.");
      return;
    }

    setSubmitting(true);
    setNotice("");

    try {
      if (editingApplication) {
        await apiRequest(`${APPLICATIONS_API}/${editingApplication._id}`, {
          method: "PUT",
          body: JSON.stringify(applicationForm),
        });
        setNotice("Your application was updated successfully!");
      } else {
        await apiRequest(APPLICATIONS_API, {
          method: "POST",
          body: JSON.stringify({
            jobId: getJobId(selectedJob),
            ...applicationForm,
          }),
        });
        setNotice("Your application was submitted successfully!");
      }

      setShowApplicationForm(false);
      setSelectedJob(null);
      setEditingApplication(null);
      await fetchMyApplications();
    } catch (err) {
      setNotice(err.message || "Unable to submit your application.");
    } finally {
      setSubmitting(false);
    }
  }

  // -------------------- PROFILE FORM --------------------

  function handleProfileChange(event) {
    const { name, value } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleProfileSave(event) {
    event.preventDefault();

    if (!token) {
      setNotice("Please log in again to update your profile.");
      return;
    }

    setSavingProfile(true);
    setNotice("");

    try {
      const data = await apiRequest(PROFILE_API, {
        method: "PUT",
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          college: profile.college,
          education: profile.education,
          skills: profile.skills,
          introduction: profile.introduction,
        }),
      });

      const updatedUser = data.user || data;

      setProfile((previous) => ({
        ...previous,
        ...updatedUser,
      }));

      setNotice("Your profile was updated successfully!");
    } catch (err) {
      setNotice(err.message || "Unable to update your profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  // -------------------- NAVIGATION --------------------

  function changePage(page) {
    setActivePage(page);
    setNotice("");

    if (page === "My Applications") {
      fetchMyApplications();
    }

    if (page === "My Profile") {
      fetchProfile();
    }
  }

  function openJob(job) {
    setSelectedJob(job);
  }

  function closeModals() {
    setSelectedJob(null);
    setShowApplicationForm(false);
    setEditingApplication(null);
  }

  // -------------------- REUSABLE JOB CARD --------------------

  function renderJobCard(job) {
    const jobId = getJobId(job);
    const applied = Boolean(getApplicationForJob(jobId));
    const saved = isJobSaved(jobId);

    return (
      <article className="pth-job-card" key={jobId}>
        <div className="pth-job-card-top">
          <div className="pth-company-logo">
            {getInitials(getCompany(job))}
          </div>

          <button
            type="button"
            className={`pth-save-button ${saved ? "saved" : ""}`}
            onClick={() => toggleSavedJob(job)}
            aria-label={saved ? "Remove saved job" : "Save job"}
            title={saved ? "Remove from saved jobs" : "Save job"}
          >
            {saved ? "♥" : "♡"}
          </button>
        </div>

        <div className="pth-job-card-content">
          <span className="pth-job-category">
            {job?.category || "Part-time opportunity"}
          </span>

          <h3>{getJobTitle(job)}</h3>
          <p className="pth-company-name">{getCompany(job)}</p>

          <div className="pth-job-meta">
            <span>⌖ {getLocation(job)}</span>
            <span>◷ {getJobType(job)}</span>
          </div>

          <div className="pth-job-card-bottom">
            <div className="pth-salary">
              <strong>{getSalary(job)}</strong>
              <small>Compensation</small>
            </div>

            {applied ? (
              <button type="button" className="pth-applied-button" disabled>
                Applied ✓
              </button>
            ) : (
              <button
                type="button"
                className="pth-small-primary"
                onClick={() => openJob(job)}
              >
                View Details
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  // -------------------- PAGE CONTENT --------------------

  function renderDashboard() {
    return (
      <>
        <section className="pth-welcome-banner">
          <div className="pth-welcome-text">
            <span className="pth-eyebrow">YOUR CAREER STARTS HERE</span>
            <h1>
              Welcome back, {firstName}! <span>✦</span>
            </h1>
            <p>
              Discover opportunities, build your experience and take the next
              step towards your future.
            </p>

            <button
              type="button"
              className="pth-banner-button"
              onClick={() => changePage("Find Jobs")}
            >
              Explore opportunities <span>→</span>
            </button>
          </div>

          <div className="pth-banner-art" aria-hidden="true">
            <div className="pth-art-circle pth-art-circle-one"></div>
            <div className="pth-art-circle pth-art-circle-two"></div>
            <div className="pth-art-card">
              <span className="pth-art-icon">✦</span>
              <strong>Grow your skills</strong>
              <small>One opportunity at a time</small>
            </div>
          </div>
        </section>

        <section className="pth-stats-grid">
          <div className="pth-stat-card">
            <div className="pth-stat-icon blue">▦</div>
            <div>
              <p>Available Jobs</p>
              <h2>{jobs.length}</h2>
              <small>Opportunities to explore</small>
            </div>
          </div>

          <div className="pth-stat-card">
            <div className="pth-stat-icon purple">▤</div>
            <div>
              <p>Applications</p>
              <h2>{myApplications.length}</h2>
              <small>Your submitted applications</small>
            </div>
          </div>

          <div className="pth-stat-card">
            <div className="pth-stat-icon orange">♡</div>
            <div>
              <p>Saved Jobs</p>
              <h2>{savedJobs.length}</h2>
              <small>Jobs you are interested in</small>
            </div>
          </div>

          <div className="pth-stat-card">
            <div className="pth-stat-icon green">✓</div>
            <div>
              <p>Accepted</p>
              <h2>
                {
                  myApplications.filter(
                    (application) =>
                      application.status?.toLowerCase() === "accepted"
                  ).length
                }
              </h2>
              <small>Successful applications</small>
            </div>
          </div>
        </section>

        <section className="pth-section">
          <div className="pth-section-heading">
            <div>
              <span className="pth-eyebrow">HANDPICKED FOR YOU</span>
              <h2>Latest opportunities</h2>
              <p>Explore some of the latest jobs posted on the platform.</p>
            </div>

            <button
              type="button"
              className="pth-text-button"
              onClick={() => changePage("Find Jobs")}
            >
              View all jobs →
            </button>
          </div>

          {loading ? (
            <div className="pth-state-card">
              <div className="pth-loader"></div>
              <p>Finding opportunities for you...</p>
            </div>
          ) : error ? (
            <div className="pth-state-card">
              <div className="pth-state-icon">!</div>
              <h3>Unable to load jobs</h3>
              <p>{error}</p>
              <button className="pth-primary-button" onClick={fetchJobs}>
                Try again
              </button>
            </div>
          ) : jobs.length === 0 ? (
            <div className="pth-state-card">
              <div className="pth-state-icon">⌕</div>
              <h3>No jobs available yet</h3>
              <p>New opportunities will appear here when employers post them.</p>
            </div>
          ) : (
            <div className="pth-job-grid">
              {jobs.slice(0, 3).map(renderJobCard)}
            </div>
          )}
        </section>

        <section className="pth-bottom-promo">
          <div>
            <span className="pth-eyebrow">MAKE YOUR PROFILE STAND OUT</span>
            <h2>Let recruiters know what makes you special.</h2>
            <p>Add your skills, education and introduction to your profile.</p>
          </div>

          <button
            type="button"
            className="pth-primary-button"
            onClick={() => changePage("My Profile")}
          >
            Complete profile →
          </button>
        </section>
      </>
    );
  }

  function renderFindJobs() {
    return (
      <section className="pth-section pth-find-section">
        <div className="pth-section-heading">
          <div>
            <span className="pth-eyebrow">FIND YOUR NEXT OPPORTUNITY</span>
            <h2>Explore jobs</h2>
            <p>Find opportunities that match your interests and skills.</p>
          </div>
          <span className="pth-result-count">{filteredJobs.length} jobs found</span>
        </div>

        <div className="pth-search-panel">
          <div className="pth-search-box">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search job title, company, skills, or keywords..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button type="button" onClick={() => setSearch("")}>
                ✕
              </button>
            )}
          </div>

          <div className="pth-filter-row">
            <div className="pth-filter-control">
              <label>Job Type</label>
              <select
                value={jobTypeFilter}
                onChange={(event) => setJobTypeFilter(event.target.value)}
              >
                {jobTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="pth-filter-control">
              <label>Location</label>
              <input
                type="text"
                placeholder="City or Remote..."
                value={locationFilter}
                onChange={(event) => setLocationFilter(event.target.value)}
              />
            </div>

            <div className="pth-filter-control">
              <label>Sort By</label>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
              >
                <option value="newest">Newest First</option>
                <option value="title">Job Title (A–Z)</option>
                <option value="company">Company (A–Z)</option>
              </select>
            </div>

            <button
              type="button"
              className="pth-clear-filters-btn"
              onClick={() => {
                setSearch("");
                setCategory("All Jobs");
                setJobTypeFilter("All Types");
                setLocationFilter("");
                setSortBy("newest");
              }}
            >
              Reset Filters
            </button>
          </div>
        </div>

        <div className="pth-category-list">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={category === item ? "active" : ""}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="pth-state-card">
            <div className="pth-loader"></div>
            <p>Loading available jobs...</p>
          </div>
        ) : error ? (
          <div className="pth-state-card">
            <h3>Something went wrong</h3>
            <p>{error}</p>
            <button className="pth-primary-button" onClick={fetchJobs}>
              Reload jobs
            </button>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="pth-state-card">
            <div className="pth-state-icon">⌕</div>
            <h3>No matching jobs found</h3>
            <p>Try another search term, location, or select a different category.</p>
            <button
              className="pth-primary-button"
              onClick={() => {
                setSearch("");
                setCategory("All Jobs");
                setJobTypeFilter("All Types");
                setLocationFilter("");
                setSortBy("newest");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="pth-job-grid">
            {filteredJobs.map(renderJobCard)}
          </div>
        )}
      </section>
    );
  }

  function renderApplications() {
    return (
      <section className="pth-section">
        <div className="pth-section-heading">
          <div>
            <span className="pth-eyebrow">YOUR JOB JOURNEY</span>
            <h2>My applications</h2>
            <p>Track the progress of the jobs you have applied for.</p>
          </div>
          <button
            type="button"
            className="pth-text-button"
            onClick={() => changePage("Find Jobs")}
          >
            Find more jobs →
          </button>
        </div>

        <div className="pth-application-summary">
          <div>
            <span>Total applications</span>
            <strong>{myApplications.length}</strong>
          </div>
          <div>
            <span>Pending</span>
            <strong>
              {
                myApplications.filter(
                  (item) => item.status?.toLowerCase() === "pending"
                ).length
              }
            </strong>
          </div>
          <div>
            <span>Accepted</span>
            <strong>
              {
                myApplications.filter(
                  (item) => item.status?.toLowerCase() === "accepted"
                ).length
              }
            </strong>
          </div>
          <div>
            <span>Rejected</span>
            <strong>
              {
                myApplications.filter(
                  (item) => item.status?.toLowerCase() === "rejected"
                ).length
              }
            </strong>
          </div>
        </div>

        {applicationsLoading ? (
          <div className="pth-state-card">
            <div className="pth-loader"></div>
            <p>Loading your applications...</p>
          </div>
        ) : myApplications.length === 0 ? (
          <div className="pth-state-card">
            <div className="pth-state-icon">▤</div>
            <h3>You haven't applied for any jobs yet</h3>
            <p>Your submitted applications and their status will appear here.</p>
            <button
              className="pth-primary-button"
              onClick={() => changePage("Find Jobs")}
            >
              Explore jobs →
            </button>
          </div>
        ) : (
          <div className="pth-application-list">
            {myApplications.map((application) => {
              const job =
                typeof application.job === "object" ? application.job : null;

              const status = (application.status || "Pending").toLowerCase();

              return (
                <article
                  className="pth-application-card"
                  key={application._id}
                >
                  <div className="pth-company-logo">
                    {getInitials(getCompany(job || {}))}
                  </div>

                  <div className="pth-application-info">
                    <h3>
                      {getJobTitle(job || { title: application.jobTitle })}
                    </h3>
                    <p>
                      {getCompany(job || {})}
                      {job?.location ? ` · ${job.location}` : ""}
                    </p>
                    <span>
                      Applied on{" "}
                      {application.createdAt
                        ? new Date(application.createdAt).toLocaleDateString()
                        : "Date unavailable"}
                      {application.skills
                        ? ` · Skills: ${application.skills}`
                        : ""}
                    </span>
                  </div>

                  <div className="pth-application-status-area">
                    <span className={`pth-status-badge ${status}`}>
                      <span className="pth-status-dot"></span>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </span>

                    {status === "pending" && (
                      <>
                        <button
                          type="button"
                          className="pth-edit-button"
                          onClick={() => openEditApplicationForm(application)}
                        >
                          Update Application
                        </button>

                        <button
                          type="button"
                          className="pth-danger-button"
                          disabled={withdrawingId === application._id}
                          onClick={() => handleWithdrawApplication(application)}
                        >
                          {withdrawingId === application._id
                            ? "Withdrawing..."
                            : "Withdraw"}
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  function renderSavedJobs() {
    return (
      <section className="pth-section">
        <div className="pth-section-heading">
          <div>
            <span className="pth-eyebrow">YOUR PERSONAL SHORTLIST</span>
            <h2>Saved jobs</h2>
            <p>Keep track of the opportunities you want to explore.</p>
          </div>
          <span className="pth-result-count">
            {savedJobs.length} saved
          </span>
        </div>

        {displayedSavedJobs.length === 0 ? (
          <div className="pth-state-card">
            <div className="pth-state-icon">♡</div>
            <h3>No saved jobs yet</h3>
            <p>
              Select the heart icon on any job card to save an opportunity here.
            </p>
            <button
              className="pth-primary-button"
              onClick={() => changePage("Find Jobs")}
            >
              Discover jobs →
            </button>
          </div>
        ) : (
          <div className="pth-job-grid">
            {displayedSavedJobs.map(renderJobCard)}
          </div>
        )}
      </section>
    );
  }

  function renderProfile() {
    return (
      <section className="pth-section">
        <div className="pth-section-heading">
          <div>
            <span className="pth-eyebrow">YOUR PROFESSIONAL IDENTITY</span>
            <h2>My profile</h2>
            <p>Keep your information updated so recruiters can learn about you.</p>
          </div>
        </div>

        {profileLoading ? (
          <div className="pth-state-card">
            <div className="pth-loader"></div>
            <p>Loading your profile...</p>
          </div>
        ) : (
          <form className="pth-profile-layout" onSubmit={handleProfileSave}>
            <div className="pth-profile-card">
              <div className="pth-profile-avatar">
                {getInitials(profile.name || user?.name)}
              </div>
              <h3>{profile.name || "Your Name"}</h3>
              <p>{profile.email || "Your email address"}</p>
              <span className="pth-student-label">STUDENT ACCOUNT</span>

              <div className="pth-profile-tip">
                <span>✦</span>
                <p>
                  A complete profile helps employers understand your
                  background and abilities.
                </p>
              </div>
            </div>

            <div className="pth-profile-form-card">
              <div className="pth-form-heading">
                <h3>Personal information</h3>
                <p>Update your details and professional introduction.</p>
              </div>

              <div className="pth-form-grid">
                <div className="pth-field">
                  <label htmlFor="profileName">Full name</label>
                  <input
                    id="profileName"
                    name="name"
                    value={profile.name}
                    onChange={handleProfileChange}
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div className="pth-field">
                  <label htmlFor="profileEmail">Email address</label>
                  <input
                    id="profileEmail"
                    value={profile.email}
                    readOnly
                    disabled
                  />
                  <small>Email cannot be changed here.</small>
                </div>

                <div className="pth-field">
                  <label htmlFor="profilePhone">Phone number</label>
                  <input
  id="profilePhone"
  name="phone"
  type="tel"
  value={profile.phone || ""}
  maxLength={10}
  onChange={(e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 10);
    handleProfileChange({
      target: {
        name: "phone",
        value: value
      }
    });
  }}
  placeholder="Enter 10-digit mobile number"
  required
/>
                </div>

                <div className="pth-field">
                  <label htmlFor="profileCollege">College / Institution</label>
                  <input
                    id="profileCollege"
                    name="college"
                    value={profile.college}
                    onChange={handleProfileChange}
                    placeholder="Enter your college name"
                  />
                </div>

                <div className="pth-field pth-field-full">
                  <label htmlFor="profileEducation">Education</label>
                  <input
                    id="profileEducation"
                    name="education"
                    value={profile.education}
                    onChange={handleProfileChange}
                    placeholder="Example: B.E. Computer Science"
                  />
                </div>

                <div className="pth-field pth-field-full">
                  <label htmlFor="profileSkills">Skills</label>
                  <textarea
                    id="profileSkills"
                    name="skills"
                    value={profile.skills}
                    onChange={handleProfileChange}
                    placeholder="Example: Java, Python, HTML, CSS..."
                    rows="3"
                  />
                </div>

                <div className="pth-field pth-field-full">
                  <label htmlFor="profileIntroduction">
                    Professional introduction
                  </label>
                  <textarea
                    id="profileIntroduction"
                    name="introduction"
                    value={profile.introduction}
                    onChange={handleProfileChange}
                    placeholder="Write a short introduction about yourself..."
                    rows="4"
                  />
                </div>
              </div>

              <div className="pth-profile-actions">
                <button
                  type="submit"
                  className="pth-primary-button"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Saving..." : "Save profile changes"}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>
    );
  }

  // -------------------- MAIN RETURN --------------------

  return (
    <div className="pth-dashboard">
      <aside className="pth-sidebar">
        <div className="pth-brand">
          <div className="pth-brand-symbol">P</div>
          <div className="pth-brand-name">
            <strong>PART TIME HUB</strong>
            <span>OPPORTUNITIES MADE SIMPLE</span>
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
              <span>{item.label}</span>
              {activePage === item.label && (
                <span className="pth-nav-indicator"></span>
              )}
            </button>
          ))}
        </nav>

        <div className="pth-sidebar-bottom">
          <div className="pth-help-card">
            <div className="pth-help-icon">✦</div>
            <strong>Keep growing!</strong>
            <p>Every opportunity is a step towards your goals.</p>
            <button
              type="button"
              onClick={() => changePage("Find Jobs")}
            >
              Explore jobs →
            </button>
          </div>

          {onBack && (
            <button className="pth-side-link" onClick={onBack}>
              ← Back
            </button>
          )}

          <button
            type="button"
            className="pth-logout-button"
            onClick={() => {
              if (onLogout) onLogout();
            }}
          >
            <span>↪</span> Logout
          </button>
        </div>
      </aside>

      <main className="pth-main">
        <header className="pth-topbar">
          <div className="pth-topbar-title">
            <span>Workspace /</span>
            <strong>{activePage}</strong>
          </div>

          <div className="pth-topbar-user">
            <div className="pth-user-text">
              <strong>{profile.name || user?.name || "Student"}</strong>
              <span>Student</span>
            </div>
            <div className="pth-user-avatar">
              {getInitials(profile.name || user?.name)}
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

          {activePage === "Dashboard" && renderDashboard()}
          {activePage === "Find Jobs" && renderFindJobs()}
          {activePage === "My Applications" && renderApplications()}
          {activePage === "Saved Jobs" && renderSavedJobs()}
          {activePage === "My Profile" && renderProfile()}

          <footer className="pth-footer">
            <span>© {new Date().getFullYear()} PART TIME HUB</span>
            <span>Connecting students with opportunities.</span>
          </footer>
        </div>
      </main>

      {/* JOB DETAILS MODAL */}

      {selectedJob && !showApplicationForm && (
        <div className="pth-modal-overlay" onClick={closeModals}>
          <div
            className="pth-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="pth-modal-close"
              onClick={closeModals}
            >
              ✕
            </button>

            <div className="pth-modal-company">
              <div className="pth-company-logo">
                {getInitials(getCompany(selectedJob))}
              </div>
              <div>
                <span className="pth-eyebrow">JOB OPPORTUNITY</span>
                <h2>{getJobTitle(selectedJob)}</h2>
                <p>{getCompany(selectedJob)}</p>
              </div>
            </div>

            <div className="pth-modal-meta">
              <span>⌖ {getLocation(selectedJob)}</span>
              <span>◷ {getJobType(selectedJob)}</span>
              <span>₹ {getSalary(selectedJob)}</span>
            </div>

            <div className="pth-modal-section">
              <h3>About this opportunity</h3>
              <p>
                {selectedJob.description ||
                  "No job description has been provided by the employer yet."}
              </p>
            </div>

            {selectedJob.requirements && (
              <div className="pth-modal-section">
                <h3>Requirements</h3>
                <p>{selectedJob.requirements}</p>
              </div>
            )}

            <div className="pth-modal-actions">
              <button
                type="button"
                className="pth-secondary-button"
                onClick={() => toggleSavedJob(selectedJob)}
              >
                {isJobSaved(getJobId(selectedJob))
                  ? "♥ Saved"
                  : "♡ Save job"}
              </button>

              {(() => {
                const existingApp = getApplicationForJob(getJobId(selectedJob));
                if (!existingApp) {
                  return (
                    <button
                      type="button"
                      className="pth-primary-button"
                      onClick={() => openApplicationForm(selectedJob)}
                    >
                      Apply now →
                    </button>
                  );
                }

                return (
                  <>
                    <button className="pth-applied-button" disabled>
                      Already applied ✓
                    </button>
                    {existingApp.status === "Pending" && (
                      <button
                        type="button"
                        className="pth-edit-button"
                        onClick={() => openEditApplicationForm(existingApp)}
                      >
                        Update application
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* APPLICATION FORM MODAL */}

      {showApplicationForm && selectedJob && (
        <div className="pth-modal-overlay" onClick={closeModals}>
          <div
            className="pth-modal pth-application-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="pth-modal-close"
              onClick={closeModals}
            >
              ✕
            </button>

            <div className="pth-form-heading">
              <span className="pth-eyebrow">
                {editingApplication ? "UPDATE YOUR APPLICATION" : "TAKE THE NEXT STEP"}
              </span>
              <h2>
                {editingApplication ? "Update job application" : "Apply for this job"}
              </h2>
              <p>
                {getJobTitle(selectedJob)} at {getCompany(selectedJob)}
              </p>
            </div>

            <form onSubmit={handleApply}>
              <div className="pth-form-grid">
                <div className="pth-field">
                  <label htmlFor="applicantType">Applicant type</label>
                  <select
                    id="applicantType"
                    name="applicantType"
                    value={applicationForm.applicantType}
                    onChange={handleApplicationChange}
                  >
                    <option value="Student">Student</option>
                    <option value="General Applicant">General Applicant</option>
                  </select>
                </div>

                <div className="pth-field">
                  <label htmlFor="applicantName">Full name *</label>
                  <input
                    id="applicantName"
                    name="applicantName"
                    value={applicationForm.applicantName}
                    onChange={handleApplicationChange}
                    required
                  />
                </div>

                <div className="pth-field">
                  <label htmlFor="applicantEmail">Email address *</label>
                  <input
                    id="applicantEmail"
                    name="email"
                    type="email"
                    value={applicationForm.email}
                    onChange={handleApplicationChange}
                    required
                  />
                </div>

                <div className="pth-field">
                  <label htmlFor="applicantPhone">Mobile Number *</label>
                  <input
                    id="applicantPhone"
                    name="phone"
                    type="tel"
                    value={applicationForm.phone || ""}
                    placeholder="Enter 10-digit mobile number"
                    maxLength={10}
                    minLength={10}
                    inputMode="numeric"
                    autoComplete="tel"
                    required
                    pattern="[6-9][0-9]{9}"
                    title="Enter a valid 10-digit Indian mobile number"
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                      handleApplicationChange({
                        target: {
                          name: "phone",
                          value,
                        },
                      });
                    }}
                  />
                  <small>
                    Enter a valid 10-digit mobile number starting with 6, 7, 8 or 9.
                  </small>
                </div>

                <div className="pth-field">
                  <label htmlFor="applicantCollege">College</label>
                  <input
                    id="applicantCollege"
                    name="college"
                    value={applicationForm.college}
                    onChange={handleApplicationChange}
                  />
                </div>

                <div className="pth-field">
                  <label htmlFor="applicantEducation">Education</label>
                  <input
                    id="applicantEducation"
                    name="education"
                    value={applicationForm.education}
                    onChange={handleApplicationChange}
                    placeholder="Your current course or qualification"
                  />
                </div>

                <div className="pth-field pth-field-full">
                  <label htmlFor="applicantSkills">Skills *</label>
                  <textarea
                    id="applicantSkills"
                    name="skills"
                    rows="2"
                    value={applicationForm.skills}
                    onChange={handleApplicationChange}
                    placeholder="Mention your relevant skills"
                    required
                  />
                </div>

                <div className="pth-field pth-field-full">
                  <label htmlFor="applicantExperience">Experience</label>
                  <textarea
                    id="applicantExperience"
                    name="experience"
                    rows="2"
                    value={applicationForm.experience}
                    onChange={handleApplicationChange}
                    placeholder="Mention your experience, if any"
                  />
                </div>

                <div className="pth-field pth-field-full">
                  <label htmlFor="applicantIntroduction">
                    Short introduction *
                  </label>
                  <textarea
                    id="applicantIntroduction"
                    name="introduction"
                    rows="3"
                    value={applicationForm.introduction}
                    onChange={handleApplicationChange}
                    placeholder="Tell the recruiter why you are suitable for this role"
                    required
                  />
                </div>
              </div>

              <div className="pth-modal-actions">
                <button
                  type="button"
                  className="pth-secondary-button"
                  onClick={closeModals}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="pth-primary-button"
                  disabled={submitting}
                >
                  {submitting
                    ? editingApplication
                      ? "Updating..."
                      : "Submitting..."
                    : editingApplication
                      ? "Save Application Changes →"
                      : "Submit application →"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentDashboard;