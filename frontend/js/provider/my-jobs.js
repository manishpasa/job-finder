
const API_URL = "http://127.0.0.1:8000";

// =========================================
// 1. AUTHENTICATION
// =========================================

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

if (!token || !username) {
    window.location.href = "../../index.html";
} else if (role !== "JOB_PROVIDER") {
    if (role === "JOB_SEEKER") {
        window.location.href = "../seeker/dashboard.html";
    } else {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("role");
        window.location.href = "../../index.html";
    }
} else {

    // =========================================
    // 2. USER INFORMATION
    // =========================================

    document.getElementById("topUsername").textContent = username;
    document.getElementById("userAvatar").textContent =
        username.charAt(0).toUpperCase();

    // =========================================
    // 3. PAGE ELEMENTS
    // =========================================

    const jobsList = document.getElementById("jobsList");
    const jobsMessage = document.getElementById("jobsMessage");
const totalJobs = document.getElementById("totalJobs");
const activeJobs = document.getElementById("activeJobs");
const inactiveJobs = document.getElementById("inactiveJobs");
const expiredJobs = document.getElementById("expiredJobs");

    const jobSearch = document.getElementById("jobSearch");
    const statusFilter = document.getElementById("statusFilter");

    let allJobs = [];

    // =========================================
    // 4. MESSAGE HANDLER
    // =========================================

    function showMessage(message, type) {
        jobsMessage.textContent = message;
        jobsMessage.className = "jobs-message " + type;
    }

    // =========================================
    // 5. HTML ESCAPING
    // =========================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    // =========================================
    // 6. EMPLOYMENT TYPE FORMAT
    // =========================================

    function formatEmployment(type) {
        const employmentTypes = {
            FULL_TIME: "Full Time",
            PART_TIME: "Part Time",
            CONTRACT: "Contract",
            INTERNSHIP: "Internship"
        };

        return employmentTypes[type] || type || "Not specified";
    }

    // =========================================
// 7. JOB STATUS CALCULATION
// =========================================

function getJobStatus(job) {
    if (!job.is_active) {
        return "INACTIVE";
    }

    if (job.deadline) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const deadline = new Date(`${job.deadline}T00:00:00`);

        if (deadline < today) {
            return "EXPIRED";
        }
    }

    return "ACTIVE";
}

// =========================================
// 8. UPDATE STATISTICS
// =========================================

function updateStatistics() {
    const activeCount = allJobs.filter(
        job => getJobStatus(job) === "ACTIVE"
    ).length;

    const inactiveCount = allJobs.filter(
        job => getJobStatus(job) === "INACTIVE"
    ).length;

    const expiredCount = allJobs.filter(
        job => getJobStatus(job) === "EXPIRED"
    ).length;

    totalJobs.textContent = allJobs.length;
    activeJobs.textContent = activeCount;
    inactiveJobs.textContent = inactiveCount;
    expiredJobs.textContent = expiredCount;
}

    // =========================================
    // 8. DISPLAY JOBS
    // =========================================

function displayJobs(jobs) {
    jobsList.innerHTML = "";

    if (jobs.length === 0) {
        jobsList.innerHTML = `
            <div class="jobs-empty">
                <h3>No jobs found</h3>
                <p>Try changing your search or publish a new job.</p>
                <a href="post-job.html" class="primary-button">
                    + Post a Job
                </a>
            </div>
        `;
        return;
    }

    jobs.forEach(job => {
        const jobItem = document.createElement("div");
        jobItem.className = "job-item";
        jobItem.dataset.action = "applicants";
        jobItem.dataset.jobId = job.id;
        jobItem.setAttribute("role", "link");
        jobItem.setAttribute("tabindex", "0");

        const jobStatus = getJobStatus(job);

        const statusClass = jobStatus.toLowerCase();
        const statusText =
            jobStatus.charAt(0) + jobStatus.slice(1).toLowerCase();

        const skills = Array.isArray(job.selected_skills)
            ? job.selected_skills
            : [];

        const skillHTML = skills.length
            ? skills.map(item => `
                <span class="job-skill-badge">
                    ${escapeHTML(item.name)}
                </span>
            `).join("")
            : `<span class="job-no-skills">No skills specified</span>`;

        jobItem.innerHTML = `
            <div class="job-main">

                <div class="job-title-row">
                    <h3>${escapeHTML(job.title)}</h3>

                    <span class="job-status ${statusClass}">
                        ${statusText}
                    </span>
                </div>

                <div class="job-meta">
                    <span>📍 ${escapeHTML(job.location)}</span>
                    <span>💼 ${escapeHTML(formatEmployment(job.employment_type))}</span>
                    <span>👥 ${escapeHTML(job.vacancies)} Vacancies</span>
                    <span>💰 ${escapeHTML(job.salary || "Not specified")}</span>
                    <span>📅 Deadline: ${escapeHTML(job.deadline || "Not specified")}</span>
                </div>





            </div>

            <div class="job-menu-container">

                <button
                    type="button"
                    class="job-menu-button"
                    data-action="menu"
                    aria-label="Job options"
                    aria-expanded="false">
                    ⋮
                </button>

                <div class="job-menu">

                    <button
                        type="button"
                        data-action="edit"
                        data-job-id="${job.id}">
                        ✏️ Edit
                    </button>

                    <button
                        type="button"
                        data-action="toggle-status"
                        data-job-id="${job.id}">
                        ${job.is_active ? "⏸ Deactivate" : "▶ Reactivate"}
                    </button>

                    <button
                        type="button"
                        class="delete-option"
                        data-action="delete"
                        data-job-id="${job.id}">
                        🗑 Delete
                    </button>

                </div>

            </div>
        `;

        jobsList.appendChild(jobItem);
    });
}

    // =========================================
    // 9. SEARCH AND FILTER
    // =========================================

    function filterJobs() {
        const searchValue = jobSearch.value.trim().toLowerCase();
        const statusValue = statusFilter.value;

        const filteredJobs = allJobs.filter(job => {
            const matchesSearch = (job.title || "")
                .toLowerCase()
                .includes(searchValue);

            const matchesStatus =
    statusValue === "ALL" ||
    statusValue === getJobStatus(job);

            return matchesSearch && matchesStatus;
        });

        displayJobs(filteredJobs);
    }

    jobSearch.addEventListener("input", filterJobs);
    statusFilter.addEventListener("change", filterJobs);

    // =========================================
    // 10. FETCH PROVIDER JOBS
    // =========================================

    async function loadJobs() {
        jobsList.innerHTML = `
            <div class="jobs-loading">Loading your job posts...</div>
        `;

        try {
            const response = await fetch(`${API_URL}/api/jobs/`, {
                headers: {
                    "Authorization": `Token ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    showMessage(
                        "Your session has expired. Please log in again.",
                        "error"
                    );
                    return;
                }

                throw new Error("Unable to load job listings.");
            }

            if (!Array.isArray(data)) {
                throw new Error("Unexpected jobs API response.");
            }

            const currentUserId = Number(localStorage.getItem("user_id"));

            allJobs = data.filter(job =>
                Number(job.provider) === currentUserId
            );

            updateStatistics();
            filterJobs();

            console.log("Provider jobs loaded:", allJobs);

        } catch (error) {
            console.error("Loading jobs failed:", error);

            jobsList.innerHTML = `
                <div class="jobs-error">
                    Unable to load your job posts. Please try again.
                </div>
            `;
        }
    }

    // =========================================
    // 11. MANAGEMENT BUTTON EVENTS
    // =========================================


jobsList.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const jobId = Number(
        button.dataset.jobId ||
        button.closest(".job-item")?.dataset.jobId
    );

    const job = allJobs.find(item => item.id === jobId);

    if (!job) return;

    // Three-dot menu
    if (action === "menu") {
        event.stopPropagation();

        const currentMenu = button
            .closest(".job-menu-container")
            .querySelector(".job-menu");

        const isOpen = currentMenu.classList.contains("show");

        document.querySelectorAll(".job-menu.show").forEach(menu => {
            menu.classList.remove("show");
            menu.closest(".job-menu-container")
                .querySelector(".job-menu-button")
                .setAttribute("aria-expanded", "false");
        });

        if (!isOpen) {
            currentMenu.classList.add("show");
            button.setAttribute("aria-expanded", "true");
        }

        return;
    }

    // Close menu after selecting an action
    document.querySelectorAll(".job-menu.show").forEach(menu => {
        menu.classList.remove("show");
        menu.closest(".job-menu-container")
            .querySelector(".job-menu-button")
            .setAttribute("aria-expanded", "false");
    });

    if (action === "applicants") {
        window.location.href = `applicants.html?job=${jobId}`;
        return;
    }

    if (action === "edit") {
        window.location.href = `post-job.html?edit=${jobId}`;
        return;
    }

    if (action === "delete") {
        deleteJob(jobId, button);
        return;
    }

    if (action === "toggle-status") {
        toggleJobStatus(jobId, button);
    }
});

document.addEventListener("click", event => {
    if (event.target.closest(".job-menu-container")) return;

    document.querySelectorAll(".job-menu.show").forEach(menu => {
        menu.classList.remove("show");

        menu.closest(".job-menu-container")
            .querySelector(".job-menu-button")
            .setAttribute("aria-expanded", "false");
    });
});

    // =========================================
// TOGGLE JOB ACTIVE STATUS
// =========================================

async function toggleJobStatus(jobId, button) {
    const job = allJobs.find(item => item.id === jobId);

    if (!job) return;

    const newStatus = !job.is_active;

    const confirmed = window.confirm(
        newStatus
            ? "Are you sure you want to reactivate this job?"
            : "Are you sure you want to deactivate this job?"
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = "Updating...";

    try {
        const response = await fetch(
            `${API_URL}/api/jobs/${jobId}/`,
            {
                method: "PATCH",
                headers: {
                    "Authorization": `Token ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    is_active: newStatus
                })
            }
        );

        if (!response.ok) {
            throw new Error("Unable to update job status.");
        }

        job.is_active = newStatus;

        updateStatistics();
        filterJobs();

        showMessage(
            newStatus
                ? "Job reactivated successfully."
                : "Job deactivated successfully.",
            "success"
        );

    } catch (error) {
        console.error("Job status update failed:", error);
        showMessage(error.message, "error");

        button.disabled = false;
        button.textContent = newStatus ? "Reactivate" : "Deactivate";
    }
}
    // =========================================
    // 12. DELETE JOB
    // =========================================

    async function deleteJob(jobId, button) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this job? This action cannot be undone."
        );

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = "Deleting...";

        try {
            const response = await fetch(
                `${API_URL}/api/jobs/${jobId}/`,
                {
                    method: "DELETE",
                    headers: {
                        "Authorization": `Token ${token}`
                    }
                }
            );

            if (!response.ok) {
                if (response.status === 401) {
                    throw new Error("Your session has expired. Please log in again.");
                }

                if (response.status === 403) {
                    throw new Error("You cannot delete this job.");
                }

                throw new Error("Unable to delete this job.");
            }

            allJobs = allJobs.filter(job => job.id !== jobId);

            updateStatistics();
            filterJobs();

            showMessage("Job deleted successfully.", "success");

        } catch (error) {
            console.error("Delete job failed:", error);

            showMessage(error.message, "error");

            button.disabled = false;
            button.textContent = "Delete";
        }
    }

    // =========================================
    // 13. INITIALIZE
    // =========================================

    loadJobs();

    console.log("My Job Posts page initialized.");
}
