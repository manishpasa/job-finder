
const API_URL = "http://127.0.0.1:8000";

// ==========================================
// AUTHENTICATION
// ==========================================

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

if (!token || !username || role !== "JOB_PROVIDER") {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    localStorage.removeItem("role");
    localStorage.removeItem("user_id");

    window.location.href = "../../index.html";
}

// ==========================================
// DOM ELEMENTS
// ==========================================

const welcomeUsername = document.getElementById("welcomeUsername");
const topUsername = document.getElementById("topUsername");
const userAvatar = document.getElementById("userAvatar");

const totalJobs = document.getElementById("totalJobs");
const totalApplicants = document.getElementById("totalApplicants");
const unreviewedApplicants = document.getElementById("unreviewedApplicants");

const recentJobs = document.getElementById("recentJobs");
const recentApplicants = document.getElementById("recentApplicants");

// ==========================================
// USER INFORMATION
// ==========================================

if (welcomeUsername) {
    welcomeUsername.textContent = username;
}

if (topUsername) {
    topUsername.textContent = username;
}

if (userAvatar) {
    userAvatar.textContent = username.charAt(0).toUpperCase();
}

// ==========================================
// API HELPER
// ==========================================

async function apiFetch(endpoint) {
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

// Handle normal and paginated API responses
function extractList(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) return data.results;
    return [];
}

// Escape dynamic content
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

// ==========================================
// LOGOUT
// ==========================================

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

// ==========================================
// DISPLAY RECENT JOBS
// ==========================================

function displayRecentJobs(jobs) {
    if (!recentJobs) return;

    if (!jobs.length) {
        recentJobs.innerHTML = `
            <div class="empty-state">
                <h3>No job posts yet</h3>
                <p>Publish your first job to start receiving applications.</p>
                <a href="post-job.html" class="primary-button">
                    + Post a Job
                </a>
            </div>
        `;
        return;
    }

    recentJobs.innerHTML = jobs.slice(0, 5).map(job => `
        <div class="recent-job-item">
            <div class="recent-job-info">
                <h3>${escapeHTML(job.title)}</h3>

                <p>
                    ${escapeHTML(job.company_name || "")}
                    ${job.location ? " · " + escapeHTML(job.location) : ""}
                </p>

                <div class="recent-job-meta">
                    <span>${escapeHTML(job.employment_type)}</span>
                    <span>${escapeHTML(job.salary || "Salary not specified")}</span>
                    <span>Deadline: ${formatDate(job.deadline)}</span>
                    <span>${Number(job.total_applicants || 0)} Applicants</span>
                </div>
            </div>

            <div>
                <span class="status-badge ${job.is_active ? "status-active" : "status-inactive"}">
                    ${job.is_active ? "Active" : "Inactive"}
                </span>
            </div>
        </div>
    `).join("");
}

// ==========================================
// DISPLAY RECENT APPLICANTS
// ==========================================

function displayRecentApplicants(applicants) {
    if (!recentApplicants) return;

    if (!applicants.length) {
        recentApplicants.innerHTML = `
            <div class="empty-state compact">
                <h3>No applicants yet</h3>
                <p>New applications will appear here when candidates apply.</p>
            </div>
        `;
        return;
    }

    recentApplicants.innerHTML = applicants.slice(0, 5).map(application => {
        const applicantName =
            application.applicant_name ||
            application.seeker_username ||
            "Applicant";

        const initial = applicantName.charAt(0).toUpperCase();

        const experience = application.experience_years !== null &&
            application.experience_years !== undefined
            ? `${application.experience_years} years experience`
            : "Experience not specified";

        const age = application.applicant_age !== null &&
            application.applicant_age !== undefined
            ? `${application.applicant_age} years old`
            : "";

        return `
            <div class="recent-applicant-item">
                <div class="applicant-avatar">
                    ${escapeHTML(initial)}
                </div>

                <div class="recent-applicant-info">
                    <h3>${escapeHTML(applicantName)}</h3>

                    <p>
                        ${escapeHTML(application.job_title || "Job")}
                    </p>

                    <p>
                        ${escapeHTML(experience)}
                        ${age ? " · " + escapeHTML(age) : ""}
                    </p>
                </div>
            </div>
        `;
    }).join("");
}

// ==========================================
// LOAD DASHBOARD DATA
// ==========================================

async function loadDashboard() {
    try {
        // Get jobs belonging to the logged-in provider.
        const jobsResponse = await apiFetch("/api/jobs/");
        const allJobs = extractList(jobsResponse);

        // Get current user ID if necessary.
        let userId = localStorage.getItem("user_id");

        if (!userId) {
            const currentUser = await apiFetch("/api/accounts/me/");
            userId = currentUser.user_id;
            localStorage.setItem("user_id", userId);
        }

        const myJobs = allJobs.filter(job =>
            Number(job.provider) === Number(userId)
        );

        // Load applicants for the provider's jobs.
        const results = await Promise.all(
            myJobs.map(async job => {
                try {
                    const response = await apiFetch(
                        `/api/applications/job/${job.id}/`
                    );

                    return extractList(response);
                } catch (error) {
                    console.error(
                        `Failed to load applicants for job ${job.id}:`,
                        error
                    );

                    return [];
                }
            })
        );

        const applicants = results.flat();

        applicants.sort((a, b) =>
            new Date(b.applied_at) - new Date(a.applied_at)
        );

        // Calculate statistics.
        const unreviewedCount = applicants.filter(application =>
            application.status === "PENDING"
        ).length;

        // Update statistics.
        if (totalJobs) {
            totalJobs.textContent = myJobs.length;
        }

        if (totalApplicants) {
            totalApplicants.textContent = applicants.length;
        }

        if (unreviewedApplicants) {
            unreviewedApplicants.textContent = unreviewedCount;
        }

        // Display latest five jobs.
        displayRecentJobs(myJobs);

        // Display latest five applicants.
        displayRecentApplicants(applicants);

    } catch (error) {
        console.error("Dashboard loading error:", error);

        if (recentJobs) {
            recentJobs.innerHTML = `
                <div class="empty-state">
                    <h3>Unable to load jobs</h3>
                    <p>Please refresh the page and try again.</p>
                </div>
            `;
        }

        if (recentApplicants) {
            recentApplicants.innerHTML = `
                <div class="empty-state compact">
                    <h3>Unable to load applicants</h3>
                    <p>Please try again later.</p>
                </div>
            `;
        }
    }
}

// ==========================================
// INITIALIZE DASHBOARD
// ==========================================

loadDashboard();
