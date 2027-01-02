
const API_URL = "http://127.0.0.1:8001";

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

let allRecommendations = [];

document.addEventListener("DOMContentLoaded", initializeRecommendations);

// =========================================
// INITIALIZE
// =========================================

async function initializeRecommendations() {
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

    document.getElementById("sortRecommendations")
        .addEventListener("change", displayRecommendations);

    await loadRecommendations();
}

// =========================================
// API
// =========================================

async function fetchAPI(endpoint) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "GET",
        headers: {
            "Authorization": `Token ${token}`,
            "Content-Type": "application/json"
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail ||
            `Request failed (${response.status}).`
        );
    }

    return data;
}

// =========================================
// LOAD RECOMMENDATIONS
// =========================================

async function loadRecommendations() {
    const container = document.getElementById("recommendedJobsContainer");

    try {
        const data = await fetchAPI("/api/matching/recommendations/");

        const jobs = Array.isArray(data.results) ? data.results : [];

        const today = getLocalDateString();

        allRecommendations = jobs.filter(job => {
            const notExpired = !job.deadline || job.deadline >= today;
            const active = job.is_active !== false;
            const match = Number(job.match_percentage) || 0;

            return notExpired && active && match >= 30;
        });

        displayRecommendations();

    } catch (error) {
        console.error("Recommendations loading failed:", error);

        container.innerHTML = `
            <div class="recommendations-empty">
                <h3>Unable to load recommendations</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}

// =========================================
// DISPLAY RECOMMENDATIONS
// =========================================

function displayRecommendations() {
    const container = document.getElementById("recommendedJobsContainer");

    const sortOrder = document.getElementById("sortRecommendations").value;

    let jobs = [...allRecommendations];

    if (sortOrder === "newest") {
        jobs.sort((a, b) =>
            new Date(b.created_at) - new Date(a.created_at)
        );
    } else {
        jobs.sort((a, b) =>
            Number(b.match_percentage) - Number(a.match_percentage)
        );
    }

    document.getElementById("totalRecommendations").textContent = jobs.length;

    document.getElementById("recommendationMessage").textContent =
        `${jobs.length} suitable opportunit${jobs.length === 1 ? "y" : "ies"} found for your profile.`;

    if (!jobs.length) {
        container.innerHTML = `
            <div class="recommendations-empty">
                <h3>No matching jobs found</h3>
                <p>
                    We couldn't find any active jobs matching your profile
                    with at least 30% compatibility.
                    Update your CV and skills to improve your recommendations.
                </p>
                <a href="my-cv.html">Update Your CV →</a>
            </div>
        `;
        return;
    }

    container.innerHTML = jobs.map(job => {
        const match = Math.round(Number(job.match_percentage) || 0);

        const skills = Array.isArray(job.selected_skills)
            ? job.selected_skills.map(skill => skill.name)
            : (job.required_skills || "")
                .split(",")
                .map(skill => skill.trim())
                .filter(Boolean);

        const skillHTML = skills.slice(0, 6).map(skill => `
            <span class="recommendation-skill-tag">
                ${escapeHTML(skill)}
            </span>
        `).join("");

        return `
            <article class="recommendation-job-card">

                <div class="recommendation-job-header">

                    <div class="recommendation-company-icon">
                        ${escapeHTML(
                            (job.company_name || "C").charAt(0).toUpperCase()
                        )}
                    </div>

                    <div class="recommendation-job-info">
                        <h3>${escapeHTML(job.title || "Untitled Job")}</h3>
                        <p>${escapeHTML(job.company_name || "Company not specified")}</p>
                    </div>

                    <div class="recommendation-match">
                        <strong>${match}%</strong>
                        <span>Match</span>
                    </div>

                </div>

                <div class="recommendation-job-meta">
                    <span>📍 ${escapeHTML(job.location || "Location not specified")}</span>
                    <span>💼 ${escapeHTML(formatEmploymentType(job.employment_type))}</span>
                    <span>💰 ${escapeHTML(job.salary || "Salary not specified")}</span>
                </div>

                <p class="recommendation-job-description">
                    ${escapeHTML(job.description || "No description provided.")}
                </p>

                ${skillHTML ? `
                    <div class="recommendation-skills">
                        ${skillHTML}
                    </div>
                ` : ""}

                <div class="recommendation-job-footer">

                    <span class="recommendation-deadline">
                        Deadline: ${formatDate(job.deadline)}
                    </span>

                    <button
                        class="recommendation-view-button"
                        onclick="viewRecommendation(${Number(job.id)})">
                        View Details →
                    </button>

                </div>

            </article>
        `;
    }).join("");
}

// =========================================
// NAVIGATION
// =========================================

function viewRecommendation(jobId) {
    window.location.href =
        `job-details.html?id=${encodeURIComponent(jobId)}`;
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
