
const API_URL = "http://127.0.0.1:8001";

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

if (!token || !username) {
    window.location.href = "../../index.html";
} else if (role !== "JOB_SEEKER") {
    if (role === "JOB_PROVIDER") {
        window.location.href = "../provider/dashboard.html";
    } else {
        localStorage.clear();
        window.location.href = "../../index.html";
    }
} else {
    initializeDashboard();
}

async function initializeDashboard() {
    const welcomeUsername = document.getElementById("welcomeUsername");
    const topUsername = document.getElementById("topUsername");
    const userAvatar = document.getElementById("userAvatar");

    welcomeUsername.textContent = username;
    topUsername.textContent = username;
    userAvatar.textContent = username.charAt(0).toUpperCase();

    await Promise.all([
        loadApplications(),
        loadRecommendations()
    ]);

    console.log("Job Seeker Dashboard initialized.");
    console.log("Logged in as:", username);
}

// =========================================
// API REQUEST HELPER
// =========================================

async function fetchAPI(endpoint) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "GET",
        headers: {
            "Authorization": `Token ${token}`,
            "Content-Type": "application/json"
        }
    });

    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    return await response.json();
}

// =========================================
// APPLICATIONS AND STATISTICS
// =========================================

async function loadApplications() {
    const container = document.getElementById("recentApplications");

    try {
        const applications = await fetchAPI("/api/applications/my/");

        const total = applications.length;
        const pending = applications.filter(
            app => app.status === "PENDING"
        ).length;
        const shortlisted = applications.filter(
            app => app.status === "SHORTLISTED"
        ).length;

        document.getElementById("totalApplications").textContent = total;
        document.getElementById("pendingApplications").textContent = pending;
        document.getElementById("shortlistedApplications").textContent = shortlisted;

        renderRecentApplications(applications);

    } catch (error) {
        console.error("Failed to load applications:", error);

        document.getElementById("totalApplications").textContent = "—";
        document.getElementById("pendingApplications").textContent = "—";
        document.getElementById("shortlistedApplications").textContent = "—";

        container.innerHTML = `
            <div class="empty-state compact">
                <h3>Unable to load applications</h3>
                <p>Please refresh the page and try again.</p>
            </div>
        `;
    }
}

// =========================================
// RECENT APPLICATIONS DISPLAY
// =========================================

function renderRecentApplications(applications) {
    const container = document.getElementById("recentApplications");

    if (!applications.length) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">✧</div>
                <h3>No applications yet</h3>
                <p>Your submitted job applications will appear here.</p>
                <a href="find-jobs.html" class="browse-jobs-link">
                    Explore Jobs →
                </a>
            </div>
        `;
        return;
    }

    const recentApplications = [...applications]
        .sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at))
        .slice(0, 5);

    container.innerHTML = recentApplications.map(app => {
        const status = (app.status || "PENDING").toLowerCase();

        return `
            <article class="recent-application-card">

                <div class="recent-application-icon">
                    ${escapeHTML(
                        (app.company_name || "C").charAt(0).toUpperCase()
                    )}
                </div>

                <div class="recent-application-info">
                    <h3>${escapeHTML(app.job_title || "Job")}</h3>

                    <p class="recent-application-company">
                        ${escapeHTML(app.company_name || "Company")}
                    </p>

                    <span class="recent-application-date">
                        <span>Applied on</span>
                        ${formatDate(app.applied_at)}
                    </span>
                </div>

                <span class="application-status ${status}">
                    ${formatStatus(app.status)}
                </span>

            </article>
        `;
    }).join("");
}

// =========================================
// RECOMMENDED JOBS
// =========================================

async function loadRecommendations() {
    const container = document.getElementById("dashboardRecommendations");

    try {
        const data = await fetchAPI("/api/matching/recommendations/");

        const jobs = data.results || [];

        renderRecommendations(jobs);

    } catch (error) {
        console.error("Failed to load recommendations:", error);

        container.innerHTML = `
            <div class="empty-state">
                <h3>Unable to load recommendations</h3>
                <p>Please refresh the page and try again.</p>
            </div>
        `;
    }
}

// =========================================
// RECOMMENDATION DISPLAY
// =========================================

function renderRecommendations(jobs) {
    const container = document.getElementById("dashboardRecommendations");

    const today = new Date();
    const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    // Remove expired and inactive jobs, then keep matches of at least 30%.
    const validJobs = jobs.filter(job => {
        const notExpired = !job.deadline || job.deadline >= todayString;
        const isActive = job.is_active !== false;
        const match = Number(job.match_percentage) || 0;

        return notExpired && isActive && match >= 0;
    });

    if (!validJobs.length) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">✧</div>
                <h3>No recommendations available</h3>
                <p>Complete your CV and add skills to discover suitable opportunities.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = validJobs.slice(0, 3).map(job => {
        const match = Math.round(Number(job.match_percentage) || 0);

        const skills = Array.isArray(job.selected_skills)
            ? job.selected_skills
            : [];

        const skillTags = skills.slice(0, 4).map(skill => `
            <span class="job-skill-tag">${escapeHTML(skill.name)}</span>
        `).join("");

        return `
            <article class="recommended-job-card">

                <div class="recommended-job-header">
                    <div class="job-company-icon">
                        ${escapeHTML((job.company_name || "C").charAt(0).toUpperCase())}
                    </div>

                    <div class="job-main-info">
                        <h3>${escapeHTML(job.title || "Untitled Job")}</h3>
                        <p>${escapeHTML(job.company_name || "Company not specified")}</p>
                    </div>

                    <div class="job-match">
                        <strong>${match}%</strong>
                        <span>Match</span>
                    </div>
                </div>

                <div class="job-meta">
                    <span>📍 ${escapeHTML(job.location || "Location not specified")}</span>
                    <span>💼 ${escapeHTML(formatEmploymentType(job.employment_type))}</span>
                </div>

                ${skillTags ? `
                    <div class="job-skills">
                        ${skillTags}
                    </div>
                ` : ""}

                <div class="recommended-job-footer">
                    <span class="match-label">Based on your profile</span>
                    <button class="view-job-btn"
                        onclick="viewRecommendedJob(${Number(job.id)})">
                        View Job →
                    </button>
                </div>

            </article>
        `;
    }).join("");
}

function formatEmploymentType(type) {
    if (!type) return "Not specified";

    return type
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

function viewRecommendedJob(jobId) {
    window.location.href =
        `job-details.html?id=${encodeURIComponent(jobId)}`;
}

// =========================================
// FORMATTING HELPERS
// =========================================

function formatDate(dateString) {
    if (!dateString) return "Date unavailable";

    return new Date(dateString).toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function formatStatus(status) {
    const labels = {
        PENDING: "Under Review",
        SHORTLISTED: "Shortlisted",
        REJECTED: "Rejected",
        HIRED: "Hired"
    };

    return labels[status] || status;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}
