const API_URL = "http://127.0.0.1:8001";

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

let currentJob = null;
let hasApplied = false;

document.addEventListener("DOMContentLoaded", initializeJobDetails);

// =========================================
// INITIALIZE
// =========================================

async function initializeJobDetails() {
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

    const params = new URLSearchParams(window.location.search);
    const jobId = params.get("id");

    if (!jobId || !/^\d+$/.test(jobId)) {
        showError("Invalid job. Please return to Find Jobs.");
        return;
    }

    try {
        const [job, applications] = await Promise.all([
            fetchAPI(`/api/jobs/${jobId}/`),
            fetchAPI("/api/applications/my/")
        ]);

        currentJob = job;

        hasApplied = applications.some(
            application => String(application.job) === String(job.id)
        );

        renderJobDetails(job);

    } catch (error) {
        console.error("Job details loading failed:", error);
        showError(error.message);
    }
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
        const message = data.detail ||
            data.non_field_errors?.join(" ") ||
            Object.entries(data).map(([key, value]) =>
                `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
            ).join("\n") ||
            `Request failed (${response.status}).`;

        throw new Error(message);
    }

    return data;
}

// =========================================
// RENDER JOB DETAILS
// =========================================

function renderJobDetails(job) {
    const container = document.getElementById("jobDetailsContainer");

    const today = getLocalDateString();

    const expired = Boolean(job.deadline && job.deadline < today);
    const inactive = job.is_active === false;

    const unavailable = expired || inactive;

    const skills = Array.isArray(job.selected_skills) &&
        job.selected_skills.length
        ? job.selected_skills.map(skill => skill.name)
        : (job.required_skills || "")
            .split(",")
            .map(skill => skill.trim())
            .filter(Boolean);

    const skillsHTML = skills.length
        ? skills.map(skill => `
            <span class="details-skill-tag">
                ${escapeHTML(skill)}
            </span>
        `).join("")
        : "<p>No specific skills listed.</p>";

    let applicationLabel = "Apply Now";
    let buttonDisabled = false;

    if (hasApplied) {
        applicationLabel = "Already Applied";
        buttonDisabled = true;
    } else if (expired) {
        applicationLabel = "Application Closed";
        buttonDisabled = true;
    } else if (inactive) {
        applicationLabel = "Job Unavailable";
        buttonDisabled = true;
    }

    container.innerHTML = `
        <article class="job-details-card">

            <div class="details-header">

                <div class="details-company-icon">
                    ${escapeHTML(
                        (job.company_name || "C").charAt(0).toUpperCase()
                    )}
                </div>

                <div class="details-title">
                    <h1>${escapeHTML(job.title || "Untitled Job")}</h1>
                    <p>${escapeHTML(job.company_name || "Company not specified")}</p>
                </div>

                <span class="details-employment">
                    ${escapeHTML(formatEmploymentType(job.employment_type))}
                </span>

            </div>

            <div class="details-meta">

                <div class="details-meta-item">
                    <span>Location</span>
                    <strong>${escapeHTML(job.location || "Not specified")}</strong>
                </div>

                <div class="details-meta-item">
                    <span>Salary</span>
                    <strong>${escapeHTML(job.salary || "Not specified")}</strong>
                </div>

                <div class="details-meta-item">
                    <span>Vacancies</span>
                    <strong>${Number(job.vacancies) || 1}</strong>
                </div>

                <div class="details-meta-item">
                    <span>Experience Required</span>
                    <strong>${Number(job.min_experience_years) || 0} years</strong>
                </div>

            </div>

            <section class="details-section">
                <h2>Job Description</h2>
                <div class="details-description">
                    ${escapeHTML(job.description || "No description provided.")}
                </div>
            </section>

            <section class="details-section">
                <h2>Required Skills</h2>
                <div class="details-skills">
                    ${skillsHTML}
                </div>
            </section>

            <section class="details-section">
                <h2>Job Information</h2>
                <div class="details-description">
                    <p><strong>Category:</strong> ${escapeHTML(job.category || "Not specified")}</p>
                    <p><strong>Employment Type:</strong> ${escapeHTML(formatEmploymentType(job.employment_type))}</p>
                    <p><strong>Application Deadline:</strong> ${formatDate(job.deadline)}</p>
                    <p><strong>Posted:</strong> ${formatDate(job.created_at?.slice(0, 10))}</p>
                </div>
            </section>

            <div class="details-footer">

                <span class="details-deadline">
                    ${
                        hasApplied
                            ? "You have already submitted an application."
                            : expired
                                ? "The application deadline has passed."
                                : inactive
                                    ? "This job is currently unavailable."
                                    : `Apply before ${formatDate(job.deadline)}`
                    }
                </span>

                <button
                    class="details-apply-button"
                    id="applyDetailsButton"
                    ${buttonDisabled ? "disabled" : ""}
                    onclick="applyForCurrentJob()">
                    ${applicationLabel}
                </button>

            </div>

            <p id="applicationMessage" role="status"></p>

        </article>
    `;

    document.title = `${job.title} | Nepal Jobs`;
}

// =========================================
// APPLY FOR JOB
// =========================================

async function applyForCurrentJob() {
    if (!currentJob || hasApplied) return;

    const today = getLocalDateString();

    if (
        currentJob.is_active === false ||
        (currentJob.deadline && currentJob.deadline < today)
    ) {
        alert("This job is no longer accepting applications.");
        renderJobDetails(currentJob);
        return;
    }

    const button = document.getElementById("applyDetailsButton");

    if (!confirm(`Are you sure you want to apply for ${currentJob.title}?`)) {
        return;
    }

    button.disabled = true;
    button.textContent = "Submitting...";

    try {
        await fetchAPI("/api/applications/apply/", {
            method: "POST",
            body: JSON.stringify({
                job: currentJob.id,
                cover_letter: ""
            })
        });

        hasApplied = true;
        renderJobDetails(currentJob);

        const message = document.getElementById("applicationMessage");

        message.textContent = "Your application was submitted successfully!";
        message.style.color = "#16845b";

    } catch (error) {
        button.disabled = false;
        button.textContent = "Apply Now";

        alert(error.message);
    }
}

// =========================================
// HELPERS
// =========================================

function getLocalDateString() {
    const today = new Date();

    return [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");
}

function formatEmploymentType(type) {
    if (!type) return "Not specified";

    return type.toLowerCase()
        .replaceAll("_", " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

function formatDate(dateString) {
    if (!dateString) return "Not specified";

    const date = new Date(`${dateString}T00:00:00`);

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

function showError(message) {
    document.getElementById("jobDetailsContainer").innerHTML = `
        <div class="details-error">
            <h2>Unable to load job details</h2>
            <p>${escapeHTML(message)}</p>
            <a href="find-jobs.html">Return to Find Jobs</a>
        </div>
    `;
}
