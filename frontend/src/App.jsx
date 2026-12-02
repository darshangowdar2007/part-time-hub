import StudentDashboard from "./StudentDashboard";
import { useState } from "react";
import "./App.css";
import EmployerDashboard from "./EmployerDashboard";

const API_URL = "http://localhost:5000/api/auth";

const categories = [
  { name: "IT & Technology", icon: "💻", color: "blue", jobs: "120+ opportunities" },
  { name: "Teaching & Tutoring", icon: "📚", color: "purple", jobs: "85+ opportunities" },
  { name: "Office & Administration", icon: "🏢", color: "orange", jobs: "60+ opportunities" },
  { name: "Design & Creativity", icon: "🎨", color: "pink", jobs: "75+ opportunities" },
  { name: "Sales & Marketing", icon: "📈", color: "green", jobs: "90+ opportunities" },
  { name: "Food & Catering", icon: "🍔", color: "yellow", jobs: "50+ opportunities" },
  { name: "Retail & Shopping", icon: "🛍️", color: "cyan", jobs: "65+ opportunities" },
  { name: "Delivery & Logistics", icon: "🚚", color: "red", jobs: "45+ opportunities" },
];

const sampleJobs = [
  {
    title: "Frontend Developer Intern",
    company: "Tech Solutions",
    type: "IT & Technology",
    location: "Bengaluru",
    pay: "₹12,000 / month",
    icon: "💻",
  },
  {
    title: "Part-Time Mathematics Tutor",
    company: "Bright Learning",
    type: "Teaching & Tutoring",
    location: "Remote",
    pay: "₹500 / hour",
    icon: "📚",
  },
  {
    title: "Social Media Assistant",
    company: "Creative Media",
    type: "Sales & Marketing",
    location: "Bengaluru",
    pay: "₹8,000 / month",
    icon: "📱",
  },
];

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

  const [selectedCategory, setSelectedCategory] =
    useState("All Categories");

  const [searchText, setSearchText] = useState("");

  // OPEN LOGIN OR REGISTER
  const openAuth = (mode) => {
    setAuthMode(mode);
    setMessage("");
    setError("");
  };

  // CLOSE LOGIN OR REGISTER
  const closeAuth = () => {
    setAuthMode(null);
    setMessage("");
    setError("");
  };

  // LOGIN AND REGISTRATION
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
      const response = await fetch(`${API_URL}${endpoint}`, {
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
      }
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setCurrentUser(null);
    setShowDashboard(false);
    setSelectedCategory("All Categories");
  };

  // SEARCH AND FILTER SAMPLE JOBS
  const filteredJobs = sampleJobs.filter((job) => {
    const matchesCategory =
      selectedCategory === "All Categories" ||
      job.type === selectedCategory;

    const matchesSearch =
      `${job.title} ${job.company} ${job.location}`
        .toLowerCase()
        .includes(searchText.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  // SELECT CATEGORY
  const selectCategory = (category) => {
    setSelectedCategory(category);

    document.getElementById("jobs")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  // SHOW EMPLOYER DASHBOARD
  if (showDashboard && currentUser?.role === "employer") {
  return (
    <EmployerDashboard onBack={() => setShowDashboard(false)} />
  );
}

if (showDashboard && currentUser?.role === "student") {
  return (
    <StudentDashboard
      user={currentUser}
      onBack={() => setShowDashboard(false)}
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
              <span className="pth-user-greeting">
                Hi, {currentUser.name}
              </span>

             {currentUser && (
  <button onClick={() => setShowDashboard(true)}>
    Dashboard
  </button>
)}

              <button
                className="pth-login-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="pth-text-btn"
                onClick={() => openAuth("login")}
              >
                Login
              </button>

              <button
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
              recruiters, and take the next step in your career.
            </p>

            <div className="pth-hero-buttons">

              <a href="#jobs" className="pth-hero-primary">
                Explore Jobs <span>→</span>
              </a>

              <button
                className="pth-hero-secondary"
                onClick={() => openAuth("register")}
              >
                Find Your Opportunity
              </button>

            </div>

            <div className="pth-hero-stats">
              <div>
                <strong>8</strong>
                <span>Job categories</span>
              </div>

              <div>
                <strong>2</strong>
                <span>Communities</span>
              </div>

              <div>
                <strong>1</strong>
                <span>Career destination</span>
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

          <div className="pth-search-panel">

            <div className="pth-search-field">
              <label>WHAT ARE YOU LOOKING FOR?</label>

              <input
                type="text"
                placeholder="Job title, skill or company"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>

            <div className="pth-search-field pth-select-field">
              <label>SELECT JOB CATEGORY</label>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option>All Categories</option>

                {categories.map((category) => (
                  <option key={category.name}>
                    {category.name}
                  </option>
                ))}

              </select>
            </div>

            <button
              className="pth-search-button"
              onClick={() =>
                document.getElementById("jobs")?.scrollIntoView({
                  behavior: "smooth",
                })
              }
            >
              Search Jobs <span>→</span>
            </button>

          </div>
        </section>

        {/* JOB CATEGORIES */}
        <section className="pth-section" id="categories">

          <div className="pth-section-heading">

            <div>
              <span className="pth-section-label">
                EXPLORE POSSIBILITIES
              </span>

              <h2>Find work in your field</h2>

              <p>
                Choose a category and discover opportunities that match
                your interests.
              </p>
            </div>

            <a href="#jobs" className="pth-view-link">
              Explore all jobs →
            </a>

          </div>

          <div className="pth-category-grid">

            {categories.map((category) => (
              <button
                className="pth-category-card"
                key={category.name}
                onClick={() => selectCategory(category.name)}
              >

                <div className={`pth-category-icon ${category.color}`}>
                  {category.icon}
                </div>

                <h3>{category.name}</h3>

                <p>{category.jobs}</p>

                <span className="pth-card-arrow">↗</span>

              </button>
            ))}

          </div>
        </section>

        {/* JOB LISTINGS */}
        <section className="pth-jobs-section" id="jobs">

          <div className="pth-section-heading">

            <div>
              <span className="pth-section-label">
                START YOUR JOURNEY
              </span>

              <h2>Explore opportunities</h2>

              <p>
                Example job cards to preview the platform's design.
              </p>
            </div>

            <span className="pth-demo-label">
              DEMO LISTINGS
            </span>

          </div>

          <div className="pth-job-grid">

            {filteredJobs.length > 0 ? (
              filteredJobs.map((job) => (

                <article className="pth-job-card" key={job.title}>

                  <div className="pth-job-top">
                    <div className="pth-job-icon">
                      {job.icon}
                    </div>

                    <span className="pth-job-type">
                      Part-time
                    </span>
                  </div>

                  <h3>{job.title}</h3>

                  <p className="pth-company">
                    {job.company}
                  </p>

                  <div className="pth-job-meta">
                    <span>📍 {job.location}</span>
                    <span>◷ Flexible hours</span>
                  </div>

                  <div className="pth-job-bottom">
                    <strong>{job.pay}</strong>

                    <button onClick={() => openAuth("login")}>
                      View job ↗
                    </button>
                  </div>

                </article>

              ))
            ) : (
              <div className="pth-no-jobs">
                No sample jobs match your search.
                Try another category or keyword.
              </div>
            )}

          </div>

          <p className="pth-demo-note">
            These are sample listings for the design preview.
            Real job postings will appear after connecting the job database.
          </p>

        </section>

        {/* STUDENT AND EMPLOYER CONNECTION */}
        <section className="pth-connection-section" id="about">

          <div className="pth-connection-copy">

            <span className="pth-section-label">
              ONE PLATFORM. TWO POSSIBILITIES.
            </span>

            <h2>Where talent meets opportunity.</h2>

            <p>
              Whether you are searching for flexible work or looking
              for the right person for your business, PART TIME HUB
              brings both sides together.
            </p>

            <a href="#home" className="pth-connection-link">
              Discover the platform →
            </a>

          </div>

          <div className="pth-connection-cards">

            <div className="pth-connect-card pth-student-card">

              <span className="pth-connect-icon">🎓</span>

              <span className="pth-connect-tag">
                FOR JOB SEEKERS
              </span>

              <h3>Find work. Build skills. Grow.</h3>

              <p>
                Discover flexible opportunities that fit around
                your studies and life.
              </p>

              <button
                onClick={() => {
                  setRole("student");
                  openAuth("register");
                }}
              >
                Join as a Student ↗
              </button>

            </div>

            <div className="pth-connect-card pth-recruiter-card">

              <span className="pth-connect-icon">🏢</span>

              <span className="pth-connect-tag">
                FOR RECRUITERS
              </span>

              <h3>Find talent. Build your team.</h3>

              <p>
                Connect with motivated people ready to contribute
                to your business.
              </p>

              <button
                onClick={() => {
                  setRole("Recruiter");
                  openAuth("register");
                }}
              >
                Join as an Recruiter ↗
              </button>

            </div>

          </div>
        </section>

        {/* CALL TO ACTION */}
        <section className="pth-cta-section">

          <span>YOUR NEXT CHAPTER BEGINS HERE</span>

          <h2>Ready to make your time count?</h2>

          <p>
            Create your account and discover new possibilities.
          </p>

          <button onClick={() => openAuth("register")}>
            Get Started Today ↗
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
          © {new Date().getFullYear()} PART TIME HUB.
          All rights reserved.
        </span>

      </footer>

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
              className="pth-modal-close"
              onClick={closeAuth}
            >
              ×
            </button>

            <div className="pth-modal-logo">P</div>

            <span className="pth-section-label">
              WELCOME TO PART TIME HUB
            </span>

            <h2>
              {authMode === "register"
                ? "Create your account"
                : "Welcome back"}
            </h2>

            <p className="pth-modal-subtitle">
              {authMode === "register"
                ? "Join a community full of opportunities."
                : "Log in to continue your journey."}
            </p>

            {message && (
              <div className="pth-success-message">
                {message}
              </div>
            )}

            {error && (
              <div className="pth-error-message">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>

              {authMode === "register" && (
                <>

                  <label>Account type</label>

                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="student">
                      JOB SEEKER
                    </option>

                    <option value="recuriter">
                      Recruiter
                    </option>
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
                onClick={() => {
                  setAuthMode(
                    authMode === "register" ? "login" : "register"
                  );

                  setMessage("");
                  setError("");
                }}
              >
                {authMode === "register"
                  ? "Login"
                  : "Create account"}
              </button>

            </p>

          </div>

        </div>

      )}

    </div>
  );
}

export default App;
