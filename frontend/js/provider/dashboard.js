
const API_URL = "http://127.0.0.1:8000";

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

const userId = localStorage.setItem("user_id", data.user_id);

// Authentication
if (!token || !username || role !== "JOB_PROVIDER") {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("role");
    localStorage.removeItem("user_id");

    window.location.href = "../../index.html";
}

// DOM elements
const welcomeUsername = document.getElementById("welcomeUsername");
const topUsername = document.getElementById("topUsername");
const userAvatar = document.getElementById("userAvatar");

const totalJobs = document.getElementById("totalJobs");
const activeJobs = document.getElementById("activeJobs");
const inactiveJobs = document.getElementById("inactiveJobs");
const totalApplicants = document.getElementById("totalApplicants");
const shortlistedCandidates = document.getElementById("shortlistedCandidates");

const recentJobs = document.getElementById("recentJobs");
const recentApplicants = document.getElementById("recentApplicants");

const companyProfileTitle = document.getElementById("companyProfileTitle");
const companyProfileDescription = document.getElementById("companyProfileDescription");

// User information
if (welcomeUsername) welcomeUsername.textContent = username;
if (topUsername) topUsername.textContent = username;

if (userAvatar) {
    userAvatar.textContent = username.charAt(0).toUpperCase();
}

// API helper
async function apiFetch(endpoint) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "GET",
        headers: {
            "Authorization": `Token ${token}`,
            "Content-Type": "application/json"
        }
    });

    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }

    return await response.json();
}

// Handle both normal and paginated API responses
function extractList(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) return data.results;
    return [];
}

// Escape dynamic content before inserting HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// Format dates
function formatDate(dateValue) {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleDateString();
}

// Sidebar menu
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");

if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("active");
    });
}

// Logout
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("role");
        localStorage.removeItem("user_id");

        window.location.href = "../../index.html";
    });
}

// Get the logged-in user's ID if it was not stored during login
async function getCurrentUserId() {
    const savedId = localStorage.getItem("user_id");

    if (savedId) {
        return Number(savedId);
    }

    const user = await apiFetch("/api/accounts/me/");

    localStorage.setItem("user_id", user.user_id);

    return Number(user.user_id);
}

// Load company profile
async function loadCompanyProfile() {
    try {
        const profile = await apiFetch("/api/accounts/profile/provider/");

        const companyName = profile.company_name || "Your company";
        const description = profile.company_description || "";

        if (companyProfileTitle) {
            companyProfileTitle.textContent = companyName;
        }

        if (companyProfileDescription) {
            companyProfileDescription.textContent =
                description || "Add a description to tell job seekers about your company.";
        }

        const isComplete = Boolean(
            profile.company_name &&
            profile.phone &&
            profile.address
        );

        const banner = document.querySelector(".profile-banner");

        if (banner) {
            banner.classList.toggle("complete", isComplete);
        }

        if (!isComplete && companyProfileDescription) {
            companyProfileDescription.textContent =
                "Your company profile needs more information. Complete it to build trust with job seekers.";
        }

    } catch (error) {
        console.error("Company profile error:", error);

        if (companyProfileTitle) {
            companyProfileTitle.textContent = "Complete your company profile";
        }

        if (companyProfileDescription) {
            companyProfileDescription.textContent =
                "Add your company information to get started.";
        }
    }
}

// Display recent job posts
function displayRecentJobs(jobs) {
    if (!recentJobs) return;

    if (jobs.length === 0) {
        recentJobs.innerHTML = `
            <div class="empty-state">
                <h3>No job posts yet</h3>
                <p>Publish your first job to start receiving applications.</p>
                <a href="post-job.html" class="dashboard-link">Post a Job</a>
            </div>
        `;
        return;
    }

    recentJobs.innerHTML = jobs.slice(0, 5).map(job => `
        <div class="recent-job-item">
            <div class="recent-job-info">
                <h4>${escapeHTML(job.title)}</h4>
                <p>
                    ${escapeHTML(job.location)}
                    · ${escapeHTML(job.employment_type)}
                </p>
            </div>

            <div>
                <span class="status-badge ${job.is_active ? "active" : "inactive"}">
                    ${job.is_active ? "Active" : "Inactive"}
                </span>
            </div>
        </div>
    `).join("") + `
        <a href="my-jobs.html" class="dashboard-link">
            View all job posts →
        </a>
    `;
}

// Display recent applicants
function displayRecentApplicants(applicants) {
    if (!recentApplicants) return;

    if (applicants.length === 0) {
        recentApplicants.innerHTML = `
            <div class="empty-state compact">
                <h3>No applicants yet</h3>
                <p>Applications will appear here when candidates apply to your jobs.</p>
            </div>
        `;
        return;
    }

    recentApplicants.innerHTML = applicants.slice(0, 5).map(application => `
        <div class="recent-applicant-item">
            <div class="recent-applicant-info">
                <h4>${escapeHTML(application.seeker_username)}</h4>
                <p>
                    Applied for ${escapeHTML(application.job_title)}
                </p>
                <small>${formatDate(application.applied_at)}</small>
            </div>

            <span class="status-badge ${escapeHTML(application.status.toLowerCase())}">
                ${escapeHTML(application.status)}
            </span>
        </div>
    `).join("") + `
        <a href="applicants.html" class="dashboard-link">
            View all applicants →
        </a>
    `;
}

// Load jobs and their applications
async function loadDashboardJobs() {
    try {
        const currentUserId = await getCurrentUserId();

        const data = await apiFetch("/api/jobs/");
        const allJobs = extractList(data);

        // Only show jobs posted by this provider
        const myJobs = allJobs.filter(job =>
            Number(job.provider) === currentUserId
        );

        const activeCount = myJobs.filter(job => job.is_active).length;
        const inactiveCount = myJobs.length - activeCount;

        if (totalJobs) totalJobs.textContent = myJobs.length;
        if (activeJobs) activeJobs.textContent = activeCount;
        if (inactiveJobs) inactiveJobs.textContent = inactiveCount;

        displayRecentJobs(myJobs);

        // Fetch applicants for each of this provider's jobs
        const results = await Promise.allSettled(
            myJobs.map(job =>
                apiFetch(`/api/applications/job/${job.id}/`)
            )
        );

        const applicants = [];

        results.forEach(result => {
            if (result.status === "fulfilled") {
                applicants.push(...extractList(result.value));
            } else {
                console.error("Could not load applicants:", result.reason);
            }
        });

        // Sort newest applications first
        applicants.sort((a, b) =>
            new Date(b.applied_at) - new Date(a.applied_at)
        );

        const shortlistedCount = applicants.filter(application =>
            application.status === "SHORTLISTED"
        ).length;

        if (totalApplicants) {
            totalApplicants.textContent = applicants.length;
        }

        if (shortlistedCandidates) {
            shortlistedCandidates.textContent = shortlistedCount;
        }

        displayRecentApplicants(applicants);

    } catch (error) {
        console.error("Dashboard loading error:", error);

        if (recentJobs) {
            recentJobs.innerHTML = `
                <div class="dashboard-message error">
                    Unable to load your job posts. Please refresh the page.
                </div>
            `;
        }

        if (recentApplicants) {
            recentApplicants.innerHTML = `
                <div class="dashboard-message error">
                    Unable to load applicants.
                </div>
            `;
        }
    }
}

// Initialize dashboard
async function initializeDashboard() {
    await Promise.allSettled([
        loadCompanyProfile(),
        loadDashboardJobs()
    ]);
}

initializeDashboard();
