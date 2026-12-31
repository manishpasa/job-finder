
const API_URL = "http://127.0.0.1:8000";

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

let allApplications = [];

document.addEventListener("DOMContentLoaded", initializeApplications);

// =========================================
// INITIALIZE
// =========================================

async function initializeApplications() {
    if (!token || !username) {
        window.location.href = "../../index.html";
        return;
    }

    if (role !== "JOB_SEEKER") {
        if (role === "JOB_PROVIDER") {
            window.location.href = "../provider/dashboard.html";
        } else {
            localStorage.clear();
            window.location.href = "../../index.html";
        }
        return;
    }

    document.getElementById("topUsername").textContent = username;
    document.getElementById("userAvatar").textContent =
        username.charAt(0).toUpperCase();

    document.getElementById("applicationSearch")
        .addEventListener("input", filterApplications);

    document.getElementById("statusFilter")
        .addEventListener("change", filterApplications);

    await loadApplications();
}

// =========================================
// API
// =========================================

async function fetchAPI(endpoint) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        headers: {
            "Authorization": `Token ${token}`,
            "Content-Type": "application/json"
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail || `Request failed (${response.status}).`
        );
    }

    return data;
}

// =========================================
// LOAD APPLICATIONS
// =========================================

async function loadApplications() {
    const container = document.getElementById("applicationsContainer");

    try {
        const data = await fetchAPI("/api/applications/my/");

        if (!Array.isArray(data)) {
            throw new Error("Unexpected applications API response.");
        }

        allApplications = data;

        updateApplicationStats();
        filterApplications();

    } catch (error) {
        console.error("Applications loading failed:", error);

        container.innerHTML = `
            <div class="applications-empty">
                <h3>Unable to load applications</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}

// =========================================
// APPLICATION STATISTICS
// =========================================

function updateApplicationStats() {
    const countStatus = status =>
        allApplications.filter(app => app.status === status).length;

    document.getElementById("totalApplications").textContent =
        allApplications.length;

    document.getElementById("pendingCount").textContent =
        countStatus("PENDING");

    document.getElementById("shortlistedCount").textContent =
        countStatus("SHORTLISTED");

    document.getElementById("rejectedCount").textContent =
        countStatus("REJECTED");

    document.getElementById("hiredCount").textContent =
        countStatus("HIRED");
}

// =========================================
// FILTER APPLICATIONS
// =========================================

function filterApplications() {
    const search = document.getElementById("applicationSearch")
        .value.trim().toLowerCase();

    const selectedStatus = document.getElementById("statusFilter").value;

    const filteredApplications = allApplications.filter(app => {
        const searchableText = [
            app.job_title,
            app.company_name
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(search);

        const matchesStatus =
            selectedStatus === "ALL" || app.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    filteredApplications.sort((a, b) =>
        new Date(b.applied_at) - new Date(a.applied_at)
    );

    displayApplications(filteredApplications);
}

// =========================================
// DISPLAY APPLICATIONS
// =========================================

function displayApplications(applications) {
    const container = document.getElementById("applicationsContainer");

    document.getElementById("applicationResultsMessage").textContent =
        `${applications.length} application${applications.length === 1 ? "" : "s"} found`;

    if (!applications.length) {
        container.innerHTML = `
            <div class="applications-empty">
                <h3>No applications found</h3>
                <p>
                    ${
                        allApplications.length
                            ? "Try changing your search or status filter."
                            : "Your submitted applications will appear here."
                    }
                </p>
                ${
                    allApplications.length
                        ? ""
                        : '<a href="find-jobs.html">Explore Jobs →</a>'
                }
            </div>
        `;
        return;
    }

    container.innerHTML = applications.map(app => {
        const status = (app.status || "PENDING").toLowerCase();

        return `
            <article class="application-history-card">

                <div class="application-company-icon">
                    ${escapeHTML(
                        (app.company_name || "C").charAt(0).toUpperCase()
                    )}
                </div>

                <div class="application-history-info">

                    <h3>${escapeHTML(app.job_title || "Job")}</h3>

                    <p class="company-name">
                        ${escapeHTML(app.company_name || "Company not specified")}
                    </p>

                    <span class="application-date">
                        Applied on ${formatDateTime(app.applied_at)}
                    </span>

                </div>

                <div class="application-history-actions">

                    <span class="application-status-badge ${status}">
                        ${formatStatus(app.status)}
                    </span>

                    <button
                        class="application-view-button"
                        onclick="viewAppliedJob(${Number(app.job)})">
                        View Job
                    </button>

                </div>

            </article>
        `;
    }).join("");
}

// =========================================
// JOB DETAILS NAVIGATION
// =========================================

function viewAppliedJob(jobId) {
    window.location.href =
        `job-details.html?id=${encodeURIComponent(jobId)}`;
}

// =========================================
// HELPERS
// =========================================

function formatStatus(status) {
    const statuses = {
        PENDING: "Pending",
        SHORTLISTED: "Shortlisted",
        REJECTED: "Rejected",
        HIRED: "Hired"
    };

    return statuses[status] || "Unknown";
}

function formatDateTime(dateString) {
    if (!dateString) return "Date unavailable";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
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
