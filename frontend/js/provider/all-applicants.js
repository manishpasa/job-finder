
const API_URL = "http://127.0.0.1:8001";

const token = localStorage.getItem("token");
const role = localStorage.getItem("role");
const username = localStorage.getItem("username");

const applicantsList = document.getElementById("applicantsList");
const applicantsMessage = document.getElementById("applicantsMessage");

const searchInput = document.getElementById("applicantSearch");
const jobFilter = document.getElementById("jobFilter");
const statusFilter = document.getElementById("applicantStatusFilter");
const sortFilter = document.getElementById("applicantSort");

let allApplicants = [];


// =====================================
// INITIALIZATION
// =====================================

function initializePage() {
    if (!token || role !== "JOB_PROVIDER") {
        window.location.href = "../../pages/login.html";
        return;
    }

    document.getElementById("topUsername").textContent =
        username || "Employer";

    document.getElementById("userAvatar").textContent =
        (username || "E").charAt(0).toUpperCase();

    loadAllApplicants();
}


// =====================================
// LOAD APPLICANTS
// =====================================

async function loadAllApplicants() {
    try {
        applicantsList.innerHTML = `
            <div class="applicants-loading">
                Loading all applicants...
            </div>
        `;

        const response = await fetch(
            `${API_URL}/api/applications/provider-all/`,
            {
                headers: {
                    Authorization: `Token ${token}`
                }
            }
        );

        if (response.status === 401 || response.status === 403) {
            throw new Error("You are not authorized to view these applicants.");
        }

        if (!response.ok) {
            throw new Error("Unable to load applicants.");
        }

        allApplicants = await response.json();

        if (!Array.isArray(allApplicants)) {
            throw new Error("Unexpected applicant data received.");
        }

        populateJobFilter();
        updateStatistics();
        renderApplicants();

    } catch (error) {
        console.error("Applicant loading error:", error);

        applicantsList.innerHTML = `
            <div class="all-applicants-empty">
                <h3>Unable to load applicants</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}


// =====================================
// POPULATE JOB FILTER
// =====================================

function populateJobFilter() {
    const jobs = new Map();

    allApplicants.forEach(applicant => {
        const jobId = applicant.job;

        if (jobId !== undefined && jobId !== null) {
            jobs.set(String(jobId), applicant.job_title || "Untitled Job");
        }
    });

    jobFilter.innerHTML = `<option value="ALL">All Jobs</option>`;

    jobs.forEach((title, id) => {
        const option = document.createElement("option");

        option.value = id;
        option.textContent = title;

        jobFilter.appendChild(option);
    });
}


// =====================================
// STATISTICS
// =====================================

function updateStatistics() {
    const countStatus = status =>
        allApplicants.filter(applicant => applicant.status === status).length;

    document.getElementById("totalApplications").textContent =
        allApplicants.length;

    document.getElementById("pendingApplications").textContent =
        countStatus("PENDING");

    document.getElementById("shortlistedApplications").textContent =
        countStatus("SHORTLISTED");

    document.getElementById("hiredApplications").textContent =
        countStatus("HIRED");

    document.getElementById("rejectedApplications").textContent =
        countStatus("REJECTED");
}


// =====================================
// FILTER AND SORT
// =====================================

function getFilteredApplicants() {
    let filtered = [...allApplicants];

    const search = searchInput.value.trim().toLowerCase();
    const selectedJob = jobFilter.value;
    const selectedStatus = statusFilter.value;
    const sortBy = sortFilter.value;

    if (search) {
        filtered = filtered.filter(applicant =>
            (applicant.applicant_name || "").toLowerCase().includes(search) ||
            (applicant.seeker_username || "").toLowerCase().includes(search) ||
            (applicant.job_title || "").toLowerCase().includes(search)
        );
    }

    if (selectedJob !== "ALL") {
        filtered = filtered.filter(
            applicant => String(applicant.job) === selectedJob
        );
    }

    if (selectedStatus !== "ALL") {
        filtered = filtered.filter(
            applicant => applicant.status === selectedStatus
        );
    }

    if (sortBy === "match") {
        filtered.sort(
            (a, b) => (b.match_percentage || 0) - (a.match_percentage || 0)
        );
    } else if (sortBy === "newest") {
        filtered.sort(
            (a, b) => new Date(b.applied_at) - new Date(a.applied_at)
        );
    } else if (sortBy === "oldest") {
        filtered.sort(
            (a, b) => new Date(a.applied_at) - new Date(b.applied_at)
        );
    }

    return filtered;
}


// =====================================
// RENDER APPLICANTS
// =====================================

function renderApplicants() {
    const applicants = getFilteredApplicants();

    if (!applicants.length) {
        applicantsList.innerHTML = `
            <div class="all-applicants-empty">
                <h3>No applicants found</h3>
                <p>
                    No candidates match your current search or filters.
                </p>
            </div>
        `;
        return;
    }

    applicantsList.innerHTML = applicants.map(applicant => {
        const name = applicant.applicant_name || applicant.seeker_username || "Applicant";
        const initial = name.charAt(0).toUpperCase();

        const status = (applicant.status || "PENDING").toLowerCase();

        const match = Number(applicant.match_percentage || 0);

        return `
            <article
                class="all-applicant-card"
                data-application-id="${Number(applicant.id)}"
                data-job-id="${Number(applicant.job)}"
                tabindex="0"
                role="button"
                aria-label="View ${escapeHTML(name)}'s application">

                <div class="all-applicant-main">

                    <div class="all-applicant-avatar">
                        ${escapeHTML(initial)}
                    </div>

                    <div class="all-applicant-info">
                        <h3>${escapeHTML(name)}</h3>

                        <p>
                            @${escapeHTML(applicant.seeker_username || "applicant")}
                        </p>

                        <p class="all-applicant-job">
                            ${escapeHTML(applicant.job_title || "Untitled Job")}
                        </p>

                        <p>
                            ${applicant.experience_years ?? 0} years experience
                        </p>
                    </div>

                </div>

                <div class="all-applicant-side">

                    <div class="all-applicant-match">
                        <strong>${match.toFixed(1)}%</strong>
                        <span>Match Score</span>
                    </div>

                    <div class="all-applicant-meta">

                        <span class="all-applicant-status ${status}">
                            ${escapeHTML(status)}
                        </span>

                        <p>
                            Applied ${formatDate(applicant.applied_at)}
                        </p>

                    </div>

                </div>

            </article>
        `;
    }).join("");

    document.querySelectorAll(".all-applicant-card").forEach(card => {
        const openDetails = () => {
            const applicationId = card.dataset.applicationId;
            const jobId = card.dataset.jobId;

            if (!applicationId || !jobId || jobId === "NaN") {
                console.error("Missing application or job ID.");
                return;
            }

            window.location.href =
                `applicant-details.html?application=${applicationId}&job=${jobId}`;
        };

        card.addEventListener("click", openDetails);

        card.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openDetails();
            }
        });
    });
}


// =====================================
// HELPERS
// =====================================

function formatDate(dateString) {
    if (!dateString) return "Date unavailable";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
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


// =====================================
// EVENT LISTENERS
// =====================================

searchInput.addEventListener("input", renderApplicants);
jobFilter.addEventListener("change", renderApplicants);
statusFilter.addEventListener("change", renderApplicants);
sortFilter.addEventListener("change", renderApplicants);


// =====================================
// START
// =====================================

initializePage();
