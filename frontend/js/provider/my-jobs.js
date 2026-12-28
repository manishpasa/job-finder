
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
    // 3. SIDEBAR AND LOGOUT
    // =========================================

    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");

    menuToggle.addEventListener("click", function () {
        sidebar.classList.toggle("open");
    });

    document.addEventListener("click", function (event) {
        if (
            window.innerWidth <= 768 &&
            !sidebar.contains(event.target) &&
            !menuToggle.contains(event.target)
        ) {
            sidebar.classList.remove("open");
        }
    });

    document.getElementById("logoutButton").addEventListener("click", function () {

        if (confirm("Are you sure you want to log out?")) {
            localStorage.removeItem("token");
            localStorage.removeItem("username");
            localStorage.removeItem("role");

            window.location.href = "../../index.html";
        }
    });


    // =========================================
    // 4. PAGE ELEMENTS
    // =========================================

    const jobsList = document.getElementById("jobsList");
    const jobsMessage = document.getElementById("jobsMessage");

    const totalJobs = document.getElementById("totalJobs");
    const activeJobs = document.getElementById("activeJobs");
    const inactiveJobs = document.getElementById("inactiveJobs");

    const jobSearch = document.getElementById("jobSearch");
    const statusFilter = document.getElementById("statusFilter");

    let allJobs = [];


    // =========================================
    // 5. MESSAGE HANDLER
    // =========================================

    function showMessage(message, type) {
        jobsMessage.textContent = message;
        jobsMessage.className = "jobs-message " + type;
    }


    // =========================================
    // 6. UPDATE STATISTICS
    // =========================================

    function updateStatistics() {

        const activeCount = allJobs.filter(
            job => job.is_active
        ).length;

        const inactiveCount = allJobs.filter(
            job => !job.is_active
        ).length;

        totalJobs.textContent = allJobs.length;
        activeJobs.textContent = activeCount;
        inactiveJobs.textContent = inactiveCount;
    }


    // =========================================
    // 7. DISPLAY JOBS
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

            const statusClass = job.is_active ? "active" : "inactive";
            const statusText = job.is_active ? "Active" : "Inactive";

            const deadline = job.deadline || "Not specified";

            const description = job.description || "No description provided.";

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
                        <span>👥 ${job.vacancies} Vacancies</span>
                        <span>💰 ${escapeHTML(job.salary || "Not specified")}</span>
                        <span>📅 Deadline: ${escapeHTML(deadline)}</span>
                    </div>

                    <p class="job-description">
                        ${escapeHTML(description)}
                    </p>

                </div>
            `;

            jobsList.appendChild(jobItem);

        });
    }


    // =========================================
    // 8. HTML ESCAPING
    // =========================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, function (character) {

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
    // 9. EMPLOYMENT TYPE FORMAT
    // =========================================

    function formatEmployment(type) {

        const employmentTypes = {
            FULL_TIME: "Full Time",
            PART_TIME: "Part Time",
            CONTRACT: "Contract",
            INTERNSHIP: "Internship"
        };

        return employmentTypes[type] || type;
    }


    // =========================================
    // 10. SEARCH AND FILTER
    // =========================================

    function filterJobs() {

        const searchValue = jobSearch.value.trim().toLowerCase();
        const statusValue = statusFilter.value;

        const filteredJobs = allJobs.filter(job => {

            const matchesSearch = job.title
                .toLowerCase()
                .includes(searchValue);

            const matchesStatus =
                statusValue === "ALL" ||
                (statusValue === "ACTIVE" && job.is_active) ||
                (statusValue === "INACTIVE" && !job.is_active);

            return matchesSearch && matchesStatus;
        });

        displayJobs(filteredJobs);
    }

    jobSearch.addEventListener("input", filterJobs);
    statusFilter.addEventListener("change", filterJobs);


    // =========================================
    // 11. FETCH PROVIDER JOBS
    // =========================================

    async function loadJobs() {

        jobsList.innerHTML = `
            <div class="jobs-loading">Loading your job posts...</div>
        `;

        try {

            const response = await fetch(`${API_URL}/api/jobs/`, {
                method: "GET",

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

            // Filter jobs by the logged-in provider's ID.
            const currentUserId = Number(
                localStorage.getItem("user_id")
            );

            allJobs = data.filter(job => {
                return Number(job.provider) === currentUserId;
            });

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
    // 12. INITIALIZE
    // =========================================

    loadJobs();

    console.log("My Job Posts page initialized.");
}
