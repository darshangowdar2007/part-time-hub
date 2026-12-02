import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";
import { API_BASE } from "./config";
import EmployerDashboard from "./EmployerDashboard";
import StudentDashboard from "./StudentDashboard";

const AUTH_API = `${API_BASE}/auth`;
const JOBS_API = `${API_BASE}/jobs`;

const categories = [
  { name: "IT & Technology", icon: "💻", color: "blue" },
  { name: "Teaching & Tutoring", icon: "📚", color: "purple" },
  { name: "Office & Administration", icon: "🏢", color: "orange" },
  { name: "Design & Creativity", icon: "🎨", color: "pink" },
  { name: "Sales & Marketing", icon: "📈", color: "green" },
  { name: "Food & Catering", icon: "🍔", color: "yellow" },
  { name: "Retail & Shopping", icon: "🛍️", color: "cyan" },
  { name: "Delivery & Logistics", icon: "🚚", color: "red" },
];

const jobTypes = ["All Types", "Part-time", "Internship", "Remote", "Temporary"];

function getCategoryIcon(categoryName) {
  const found = categories.find((c) => c.name === categoryName);
  return found ? found.icon : "💼";
}

function App() {
  const [authMode, setAuthMode] = useState(null);
  const [role, setRole] = useState("student");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [showDashboard, setShowDashboard] = useState(false);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  // Live jobs from backend
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);

  // Search & filter state
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedJobType, setSelectedJobType] = useState("All Types");
  const [locationFilter, setLocationFilter] = useState("");
  const [searchText, setSearchText] = useState("");

  const fetchLiveJobs = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setJobsLoading(true);
    }
    setJobsError("");
    try {
      const response = await fetch(JOBS_API);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load live jobs.");
      }

      setJobs(Array.isArray(data) ? data : data.jobs || []);
    } catch (err) {
      setJobsError(err.message || "Unable to connect to job server.");
    } finally {
      setJobsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch(JOBS_API)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Unable to load live jobs.");
        }
        if (active) {
          setJobs(Array.isArray(data) ? data : data.jobs || []);
          setJobsError("");
        }
      })
      .catch((err) => {
        if (active) {
          setJobsError(err.message || "Unable to connect to job server.");
        }
      })
      .finally(() => {
        if (active) {
          setJobsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const openAuth = (mode) => {
    setAuthMode(mode);
    setMessage("");
    setError("");
  };

  const closeAuth = () => {
    setAuthMode(null);
    setMessage("");
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    const isRegister = authMode === "register";
    const endpoint = isRegister ? "/register" : "/login";

    const body = isRegister
      ? { name, email, password, role, phone }
      : { email, password };

    try {
      const response = await fetch(`${AUTH_API}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || "Something went wrong."
        );
      }

      if (isRegister) {
        setMessage("Account created successfully! Please log in.");
        setAuthMode("login");
        setName("");
        setPhone("");
        setPassword("");
      } else {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        setCurrentUser(data.user);
        setPassword("");
        closeAuth();
        setShowDashboard(true);
      }
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setCurrentUser(null);
    setShowDashboard(false);
    setSelectedCategory("All Categories");
    fetchLiveJobs();
  };

  const filteredJobs = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();

    return jobs.filter((job) => {
      const matchesCategory =
        selectedCategory === "All Categories" ||
        job.category === selectedCategory;

      const matchesJobType =
        selectedJobType === "All Types" ||
        (job.jobType || "Part-time") === selectedJobType;

      const matchesLocation =
        !loc || (job.location || "").toLowerCase().includes(loc);

      const matchesSearch =
        !query ||
        `${job.title || ""} ${job.company || ""} ${job.location || ""} ${job.category || ""} ${job.description || ""}`
          .toLowerCase()
          .includes(query);

      return (
        matchesCategory && matchesJobType && matchesLocation && matchesSearch
      );
    });
  }, [jobs, selectedCategory, selectedJobType, locationFilter, searchText]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const job of jobs) {
      counts[job.category] = (counts[job.category] || 0) + 1;
    }
    return counts;
  }, [jobs]);

  const hasActiveFilters =
    searchText.trim() !== "" ||
    selectedCategory !== "All Categories" ||
    selectedJobType !== "All Types" ||
    locationFilter.trim() !== "";

  const clearFilters = () => {
    setSearchText("");
    setSelectedCategory("All Categories");
    setSelectedJobType("All Types");
    setLocationFilter("");
  };

  const selectCategory = (category) => {
    setSelectedCategory(category);
    document.getElementById("jobs")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  const handleBackFromDashboard = () => {
    setShowDashboard(false);
    fetchLiveJobs();
  };

  if (showDashboard && currentUser?.role === "employer") {
    return (
      <EmployerDashboard
        user={currentUser}
        onBack={handleBackFromDashboard}
        onLogout={handleLogout}
      />
    );
  }

  if (showDashboard && currentUser?.role === "student") {
    return (
      <StudentDashboard
        user={currentUser}
        onBack={handleBackFromDashboard}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="pth-app">
      {/* NAVIGATION BAR */}
      <header className="pth-navbar">
        <a href="#home" className="pth-logo">
          <span className="pth-logo-icon">P</span>
          PART TIME <span>HUB</span>
        </a>

        <nav className="pth-nav-links">
          <a href="#home">Home</a>
          <a href="#categories">Categories</a>
          <a href="#jobs">Find Jobs</a>
          <a href="#about">About</a>
        </nav>

        <div className="pth-nav-actions">
          {currentUser ? (
            <>
              <span className="pth-user-greeting">Hi, {currentUser.name}</span>

              <button
                type="button"
                className="pth-dashboard-btn"
                onClick={() => setShowDashboard(true)}
              >
                Dashboard
              </button>

              <button
                type="button"
                className="pth-login-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="pth-text-btn"
                onClick={() => openAuth("login")}
              >
                Login
              </button>

              <button
                type="button"
                className="pth-primary-btn"
                onClick={() => openAuth("register")}
              >
                Join Now <span>↗</span>
              </button>
            </>
          )}
        </div>
      </header>

      <main>
        {/* HERO SECTION */}
        <section className="pth-hero" id="home">
          <div className="pth-hero-overlay"></div>

          <div className="pth-hero-content">
            <div className="pth-eyebrow">
              <span className="pth-live-dot"></span>
              OPPORTUNITIES THAT FIT YOUR LIFE
            </div>

            <h1>
              Your Talent.
              <br />
              Your Time.
              <br />
              <span>Your Opportunity.</span>
            </h1>

            <p>
              Discover flexible part-time jobs, connect with trusted
              employers, and take the next step in your career.
            </p>

            <div className="pth-hero-buttons">
              <a href="#jobs" className="pth-hero-primary">
                Explore Jobs <span>→</span>
              </a>

              {currentUser ? (
                <button
                  type="button"
                  className="pth-hero-secondary"
                  onClick={() => setShowDashboard(true)}
                >
                  Open My Dashboard
                </button>
              ) : (
                <button
                  type="button"
                  className="pth-hero-secondary"
                  onClick={() => openAuth("register")}
                >
                  Find Your Opportunity
                </button>
              )}
            </div>

            <div className="pth-hero-stats">
              <div>
                <strong>{jobs.length}</strong>
                <span>Open jobs</span>
              </div>

              <div>
                <strong>8</strong>
                <span>Job categories</span>
              </div>

              <div>
                <strong>2</strong>
                <span>Communities</span>
              </div>
            </div>
          </div>

          <div className="pth-hero-tag">
            <span>✦</span> Work smarter. Grow faster.
          </div>
        </section>

        {/* JOB SEARCH SECTION */}
        <section className="pth-search-section">
          <div className="pth-search-heading">
            <span>YOUR NEXT OPPORTUNITY STARTS HERE</span>
            <h2>Find a job that fits you</h2>
          </div>

          <form
            className="pth-search-panel"
            onSubmit={(e) => {
              e.preventDefault();
              document.getElementById("jobs")?.scrollIntoView({
                behavior: "smooth",
              });
            }}
          >
            <div className="pth-search-field">
              <label htmlFor="homeSearch">WHAT ARE YOU LOOKING FOR?</label>
              <input
                id="homeSearch"
                type="text"
                placeholder="Job title, skill or company"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            <div className="pth-search-field pth-select-field">
              <label htmlFor="homeCategory">CATEGORY</label>
              <select
                id="homeCategory"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="All Categories">All Categories</option>
                {categories.map((category) => (
                  <option key={category.name} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="pth-search-field pth-select-field">
              <label htmlFor="homeJobType">JOB TYPE</label>
              <select
                id="homeJobType"
                value={selectedJobType}
                onChange={(e) => setSelectedJobType(e.target.value)}
              >
                {jobTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="pth-search-field pth-select-field">
              <label htmlFor="homeLocation">LOCATION</label>
              <input
                id="homeLocation"
                type="text"
                placeholder="City or Remote"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
              />
            </div>

            <button type="submit" className="pth-search-button">
              Search Jobs <span>→</span>
            </button>
          </form>

          {hasActiveFilters && (
            <div className="pth-search-reset-row">
              <span>
                Showing <strong>{filteredJobs.length}</strong> of{" "}
                <strong>{jobs.length}</strong> open opportunities
              </span>
              <button
                type="button"
                className="pth-clear-search-btn"
                onClick={clearFilters}
              >
                Clear all filters ✕
              </button>
            </div>
          )}
        </section>

        {/* JOB CATEGORIES */}
        <section className="pth-section" id="categories">
          <div className="pth-section-heading">
            <div>
              <span className="pth-section-label">EXPLORE POSSIBILITIES</span>
              <h2>Find work in your field</h2>
              <p>
                Choose a category and discover live opportunities that match your
                interests.
              </p>
            </div>

            <a href="#jobs" className="pth-view-link">
              Explore all jobs →
            </a>
          </div>

          <div className="pth-category-grid">
            {categories.map((category) => {
              const count = categoryCounts[category.name] || 0;
              return (
                <button
                  type="button"
                  className="pth-category-card"
                  key={category.name}
                  onClick={() => selectCategory(category.name)}
                >
                  <div className={`pth-category-icon ${category.color}`}>
                    {category.icon}
                  </div>

                  <h3>{category.name}</h3>

                  <p>
                    {count} open {count === 1 ? "job" : "jobs"}
                  </p>

                  <span className="pth-card-arrow">↗</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* LIVE JOB LISTINGS */}
        <section className="pth-jobs-section" id="jobs">
          <div className="pth-section-heading">
            <div>
              <span className="pth-section-label">START YOUR JOURNEY</span>
              <h2>Explore opportunities</h2>
              <p>
                Browse live part-time roles published by verified employers on
                PART TIME HUB.
              </p>
            </div>

            <span className="pth-live-badge">
              ● {filteredJobs.length} LIVE{" "}
              {filteredJobs.length === 1 ? "LISTING" : "LISTINGS"}
            </span>
          </div>

          <div className="pth-job-grid">
            {jobsLoading ? (
              <div className="pth-no-jobs">Loading live job listings...</div>
            ) : jobsError ? (
              <div className="pth-no-jobs">
                {jobsError}{" "}
                <button
                  type="button"
                  className="pth-clear-search-btn"
                  style={{ marginLeft: "10px" }}
                  onClick={fetchLiveJobs}
                >
                  Retry
                </button>
              </div>
            ) : filteredJobs.length > 0 ? (
              filteredJobs.map((job) => (
                <article className="pth-job-card" key={job._id}>
                  <div className="pth-job-top">
                    <div className="pth-job-icon">
                      {getCategoryIcon(job.category)}
                    </div>

                    <span className="pth-job-type">
                      {job.jobType || "Part-time"}
                    </span>
                  </div>

                  <h3>{job.title}</h3>

                  <p className="pth-company">{job.company}</p>

                  <div className="pth-job-meta">
                    <span>📍 {job.location}</span>
                    <span>🏷️ {job.category}</span>
                  </div>

                  <div className="pth-job-bottom" style={{ marginTop: "auto" }}>
                    <strong>{job.salary || "Not specified"}</strong>

                    <button
                      type="button"
                      onClick={() => setSelectedJob(job)}
                    >
                      View job ↗
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="pth-no-jobs">
                {jobs.length === 0
                  ? "No open jobs have been posted yet. Employers can publish new opportunities from their dashboard."
                  : "No jobs match your search filters. Try another keyword, job type, or location."}
                {hasActiveFilters && (
                  <div style={{ marginTop: "12px" }}>
                    <button
                      type="button"
                      className="pth-clear-search-btn"
                      onClick={clearFilters}
                    >
                      Reset Filters
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* STUDENT AND EMPLOYER CONNECTION */}
        <section className="pth-connection-section" id="about">
          <div className="pth-connection-copy">
            <span className="pth-section-label">
              ONE PLATFORM. TWO POSSIBILITIES.
            </span>

            <h2>Where talent meets opportunity.</h2>

            <p>
              Whether you are searching for flexible work or looking for the
              right person for your business, PART TIME HUB brings both sides
              together.
            </p>

            <a href="#home" className="pth-connection-link">
              Discover the platform →
            </a>
          </div>

          <div className="pth-connection-cards">
            <div className="pth-connect-card pth-student-card">
              <span className="pth-connect-icon">🎓</span>

              <span className="pth-connect-tag">FOR JOB SEEKERS</span>

              <h3>Find work. Build skills. Grow.</h3>

              <p>
                Discover flexible opportunities that fit around your studies and
                life.
              </p>

              <button
                type="button"
                onClick={() => {
                  setRole("student");
                  openAuth("register");
                }}
              >
                Join as a Student ↗
              </button>
            </div>

            <div className="pth-connect-card pth-employer-card">
              <span className="pth-connect-icon">🏢</span>

              <span className="pth-connect-tag">FOR EMPLOYERS</span>

              <h3>Find talent. Build your team.</h3>

              <p>
                Connect with motivated people ready to contribute to your
                business.
              </p>

              <button
                type="button"
                onClick={() => {
                  setRole("employer");
                  openAuth("register");
                }}
              >
                Join as an Employer ↗
              </button>
            </div>
          </div>
        </section>

        {/* CALL TO ACTION */}
        <section className="pth-cta-section">
          <span>YOUR NEXT CHAPTER BEGINS HERE</span>

          <h2>Ready to make your time count?</h2>

          <p>Create your account and discover new possibilities.</p>

          <button
            type="button"
            onClick={() =>
              currentUser ? setShowDashboard(true) : openAuth("register")
            }
          >
            {currentUser ? "Go to Dashboard ↗" : "Get Started Today ↗"}
          </button>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="pth-footer">
        <a href="#home" className="pth-logo pth-footer-logo">
          <span className="pth-logo-icon">P</span>
          PART TIME <span>HUB</span>
        </a>

        <p>Connecting people, skills and opportunities.</p>

        <span>
          © {new Date().getFullYear()} PART TIME HUB. All rights reserved.
        </span>
      </footer>

      {/* HOMEPAGE JOB DETAILS MODAL */}
      {selectedJob && (
        <div
          className="pth-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedJob(null);
            }
          }}
        >
          <div className="pth-auth-modal pth-home-job-modal">
            <button
              type="button"
              className="pth-modal-close"
              onClick={() => setSelectedJob(null)}
            >
              ×
            </button>

            <span className="pth-section-label">{selectedJob.category}</span>
            <h2>{selectedJob.title}</h2>
            <p className="pth-modal-subtitle" style={{ marginBottom: 0 }}>
              {selectedJob.company}
            </p>

            <div className="pth-home-job-meta">
              <span>📍 {selectedJob.location}</span>
              <span>◷ {selectedJob.jobType || "Part-time"}</span>
              <span>💰 {selectedJob.salary || "Not specified"}</span>
            </div>

            <p className="pth-home-job-desc">{selectedJob.description}</p>

            {currentUser ? (
              <button
                type="button"
                className="pth-auth-submit"
                style={{ width: "100%" }}
                onClick={() => {
                  setSelectedJob(null);
                  setShowDashboard(true);
                }}
              >
                {currentUser.role === "student"
                  ? "Open Student Dashboard to Apply →"
                  : "Open Employer Dashboard →"}
              </button>
            ) : (
              <button
                type="button"
                className="pth-auth-submit"
                style={{ width: "100%" }}
                onClick={() => {
                  setSelectedJob(null);
                  openAuth("login");
                }}
              >
                Login to Apply →
              </button>
            )}
          </div>
        </div>
      )}

      {/* LOGIN AND REGISTRATION MODAL */}
      {authMode && (
        <div
          className="pth-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeAuth();
            }
          }}
        >
          <div className="pth-auth-modal">
            <button
              type="button"
              className="pth-modal-close"
              onClick={closeAuth}
            >
              ×
            </button>

            <div className="pth-modal-logo">P</div>

            <span className="pth-section-label">WELCOME TO PART TIME HUB</span>

            <h2>
              {authMode === "register" ? "Create your account" : "Welcome back"}
            </h2>

            <p className="pth-modal-subtitle">
              {authMode === "register"
                ? "Join a community full of opportunities."
                : "Log in to continue your journey."}
            </p>

            {message && <div className="pth-success-message">{message}</div>}

            {error && <div className="pth-error-message">{error}</div>}

            <form onSubmit={handleSubmit}>
              {authMode === "register" && (
                <>
                  <label>Account type</label>

                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="student">Student / Job Seeker</option>
                    <option value="employer">Employer / Recruiter</option>
                  </select>

                  <label>Full name</label>

                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />

                  <label>Phone number</label>

                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your phone number"
                  />
                </>
              )}

              <label>Email address</label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />

              <label>Password</label>

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                minLength={6}
                required
              />

              <button
                className="pth-auth-submit"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : authMode === "register"
                    ? "Create Account →"
                    : "Login →"}
              </button>
            </form>

            <p className="pth-auth-switch">
              {authMode === "register"
                ? "Already have an account?"
                : "New to PART TIME HUB?"}

              <button
                type="button"
                onClick={() => {
                  setAuthMode(
                    authMode === "register" ? "login" : "register"
                  );
                  setMessage("");
                  setError("");
                }}
              >
                {authMode === "register" ? "Login" : "Create account"}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
