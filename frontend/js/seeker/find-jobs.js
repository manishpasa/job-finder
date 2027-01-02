
const API_URL = "http://127.0.0.1:8001";

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

let allJobs = [];
let appliedJobIds = new Set();

document.addEventListener("DOMContentLoaded", initializeFindJobs);

async function initializeFindJobs() {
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

    setupEventListeners();

    await Promise.all([
        loadJobs(),
        loadMyApplications()
    ]);


}

// =========================================
// API HELPER
// =========================================

async function fetchAPI(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Authorization": `Token ${token}`,
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail || data.non_field_errors?.[0] ||
            "Something went wrong."
        );
    }

    return data;
}

// =========================================
// LOAD JOBS
// =========================================

async function loadJobs() {
    const container = document.getElementById("jobsContainer");

    try {
        allJobs = await fetchAPI("/api/jobs/");

        if (!Array.isArray(allJobs)) {
            throw new Error("Unexpected jobs API response.");
        }

        updateJobCount(allJobs.length);
        filterAndDisplayJobs();

    } catch (error) {
        console.error("Jobs loading failed:", error);

        container.innerHTML = `
            <div class="jobs-empty">
                <h3>Unable to load jobs</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}

// =========================================
// LOAD EXISTING APPLICATIONS
// =========================================

async function loadMyApplications() {
    try {
        const applications = await fetchAPI("/api/applications/my/");

        appliedJobIds = new Set(
            applications.map(app => String(app.job))
        );

        filterAndDisplayJobs();

    } catch (error) {
        console.error("Applications loading failed:", error);
    }
}

// =========================================
// EVENT LISTENERS
// =========================================

function setupEventListeners() {
    document.getElementById("searchButton")
        .addEventListener("click", filterAndDisplayJobs);

    document.getElementById("jobSearch")
        .addEventListener("input", filterAndDisplayJobs);

    document.getElementById("locationFilter")
        .addEventListener("input", filterAndDisplayJobs);

    document.getElementById("sortJobs")
        .addEventListener("change", filterAndDisplayJobs);

    document.querySelectorAll('input[name="employmentType"]')
        .forEach(input => {
            input.addEventListener("change", filterAndDisplayJobs);
        });

    document.getElementById("clearFilters")
        .addEventListener("click", clearFilters);
}

// =========================================
// FILTER AND SORT JOBS
// =========================================

function filterAndDisplayJobs() {
    const search = document.getElementById("jobSearch")
        .value.trim().toLowerCase();

    const location = document.getElementById("locationFilter")
        .value.trim().toLowerCase();

    const selectedTypes = Array.from(
        document.querySelectorAll('input[name="employmentType"]:checked')
    ).map(input => input.value);

    const today = new Date();

const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

// Hide jobs whose application deadlines have passed.
const availableJobs = allJobs.filter(job =>
    !job.deadline || job.deadline >= todayString
);

let filteredJobs = availableJobs.filter(job => {
        const searchableText = [
            job.title,
            job.category,
            job.description,
            job.company_name,
            job.required_skills
        ].join(" ").toLowerCase();

        const matchesSearch = !search ||
            searchableText.includes(search);

        const matchesLocation = !location ||
            (job.location || "").toLowerCase().includes(location);

        const matchesType = selectedTypes.length === 0 ||
            selectedTypes.includes(job.employment_type);

        return matchesSearch && matchesLocation && matchesType;
    });

    const sortOrder = document.getElementById("sortJobs").value;

    filteredJobs.sort((a, b) => {
        const dateA = new Date(a.created_at);
        const dateB = new Date(b.created_at);

        return sortOrder === "oldest"
            ? dateA - dateB
            : dateB - dateA;
    });

    updateJobCount(filteredJobs.length);
    displayJobs(filteredJobs);
}

// =========================================
// DISPLAY JOB CARDS
// =========================================

function displayJobs(jobs) {
    const container = document.getElementById("jobsContainer");

    document.getElementById("resultsMessage").textContent =
        `${jobs.length} job${jobs.length === 1 ? "" : "s"} found`;

    if (!jobs.length) {
        container.innerHTML = `
            <div class="jobs-empty">
                <h3>No jobs found</h3>
                <p>Try changing your search or filters.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = jobs.map(job => {
        const alreadyApplied = appliedJobIds.has(String(job.id));

        const skills = (job.required_skills || "")
            .split(",")
            .map(skill => skill.trim())
            .filter(Boolean)
            .slice(0, 4);

        const skillHTML = skills.map(skill => `
            <span class="job-skill-tag">${escapeHTML(skill)}</span>
        `).join("");

        return `
            <article class="find-job-card">

                <div class="find-job-card-header">

                    <div class="job-company-icon">
                        ${escapeHTML(
                            (job.company_name || "C").charAt(0).toUpperCase()
                        )}
                    </div>

                    <div class="find-job-main-info">
                        <h3>${escapeHTML(job.title)}</h3>
                        <p>${escapeHTML(job.company_name || "Company not specified")}</p>
                    </div>

                    <span class="employment-badge">
                        ${escapeHTML(formatEmploymentType(job.employment_type))}
                    </span>

                </div>

                <div class="find-job-meta">
                    <span>📍 ${escapeHTML(job.location || "Location not specified")}</span>
                    <span>💰 ${escapeHTML(job.salary || "Salary not specified")}</span>
                    <span>👥 ${Number(job.vacancies) || 1} Vacancy</span>
                </div>

                <p class="find-job-description">
                    ${escapeHTML(job.description || "No description provided.")}
                </p>

                ${skillHTML ? `
                    <div class="job-skills">
                        ${skillHTML}
                    </div>
                ` : ""}

                <div class="find-job-footer">

                    <span class="job-deadline">
                        Deadline: ${formatDate(job.deadline)}
                    </span>

                    <div class="find-job-actions">

                        <button
                            class="details-button"
                            onclick="openJobDetails(${Number(job.id)})">
                            View Details
                        </button>

                        <button
                            class="apply-button"
                            ${alreadyApplied ? "disabled" : ""}
                            onclick="applyForJob(${Number(job.id)})">
                            ${alreadyApplied ? "Applied" : "Apply Now"}
                        </button>

                    </div>

                </div>

            </article>
        `;
    }).join("");
}

// =========================================
// JOB DETAILS PAGE
// =========================================

function openJobDetails(jobId) {
    window.location.href =
        `job-details.html?id=${encodeURIComponent(jobId)}`;
}
// =========================================
// APPLY FOR JOB
// =========================================

async function applyForJob(jobId) {
    if (appliedJobIds.has(String(jobId))) {
        alert("You have already applied for this job.");
        return;
    }

    const job = allJobs.find(item => item.id === jobId);

    if (!job) return;

    if (!confirm(`Are you sure you want to apply for ${job.title}?`)) {
        return;
    }

    try {
        await fetchAPI("/api/applications/apply/", {
            method: "POST",
            body: JSON.stringify({
                job: jobId,
                cover_letter: ""
            })
        });

        appliedJobIds.add(String(jobId));

        filterAndDisplayJobs();

        alert("Your application was submitted successfully!");

    } catch (error) {
        alert(error.message);
    }
}

// =========================================
// CLEAR FILTERS
// =========================================

function clearFilters() {
    document.getElementById("jobSearch").value = "";
    document.getElementById("locationFilter").value = "";

    document.querySelectorAll('input[name="employmentType"]')
        .forEach(input => input.checked = false);

    document.getElementById("sortJobs").value = "newest";

    filterAndDisplayJobs();
}

// =========================================
// HELPERS
// =========================================

function updateJobCount(count) {
    document.getElementById("totalJobs").textContent = count;
}

function formatEmploymentType(type) {
    if (!type) return "Not specified";

    return type.toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

function formatDate(dateString) {
    if (!dateString) return "Not specified";

    return new Date(`${dateString}T00:00:00`).toLocaleDateString(
        "en-US",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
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
