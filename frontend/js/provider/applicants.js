
const API_URL = "http://127.0.0.1:8000";

// =========================================
// 1. AUTHENTICATION
// =========================================

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");
const userId = Number(localStorage.getItem("user_id"));

const params = new URLSearchParams(window.location.search);
const jobId = Number(params.get("job"));

if (!token || !username) {
    window.location.href = "../../index.html";
} else if (role !== "JOB_PROVIDER") {
    if (role === "JOB_SEEKER") {
        window.location.href = "../seeker/dashboard.html";
    } else {
        localStorage.clear();
        window.location.href = "../../index.html";
    }
} else if (!jobId || jobId < 1) {
    document.getElementById("applicantsList").innerHTML = `
        <div class="applicants-error">
            Invalid job selection. Please return to My Jobs.
        </div>
    `;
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

    const jobTitle = document.getElementById("jobTitle");
    const jobMeta = document.getElementById("jobMeta");

    const applicantCount = document.getElementById("applicantCount");
    const totalApplications = document.getElementById("totalApplications");
    const pendingApplications = document.getElementById("pendingApplications");
    const shortlistedApplications = document.getElementById("shortlistedApplications");
    const hiredApplications = document.getElementById("hiredApplications");

    const applicantsList = document.getElementById("applicantsList");
    const applicantsMessage = document.getElementById("applicantsMessage");

    const applicantSearch = document.getElementById("applicantSearch");
   const applicantStatusFilter =
    document.getElementById("applicantStatusFilter");

const applicantSort =
    document.getElementById("applicantSort");

let allApplicants = [];

    // =========================================
    // 4. MESSAGE HANDLER
    // =========================================

    function showMessage(message, type) {
        applicantsMessage.textContent = message;
        applicantsMessage.className = "applicants-message " + type;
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
    // 6. DATE FORMAT
    // =========================================

    function formatDate(dateValue) {
        if (!dateValue) return "Not available";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    // =========================================
    // 7. STATUS FORMAT
    // =========================================

    function formatStatus(status) {
        const statuses = {
            PENDING: "Pending",
            SHORTLISTED: "Shortlisted",
            REJECTED: "Rejected",
            HIRED: "Hired"
        };

        return statuses[status] || status || "Unknown";
    }

    // =========================================
    // 8. UPDATE STATISTICS
    // =========================================

    function updateStatistics() {
        const pending = allApplicants.filter(
            applicant => applicant.status === "PENDING"
        ).length;

        const shortlisted = allApplicants.filter(
            applicant => applicant.status === "SHORTLISTED"
        ).length;

        const hired = allApplicants.filter(
            applicant => applicant.status === "HIRED"
        ).length;

        applicantCount.textContent = allApplicants.length;
        totalApplications.textContent = allApplicants.length;
        pendingApplications.textContent = pending;
        shortlistedApplications.textContent = shortlisted;
        hiredApplications.textContent = hired;
    }

    // =========================================
    // 9. DISPLAY APPLICANTS
    // =========================================

    function displayApplicants(applicants) {
        applicantsList.innerHTML = "";

        if (applicants.length === 0) {
            applicantsList.innerHTML = `
                <div class="applicants-empty">
                    <h3>No applicants found</h3>
                    <p>
                        No applications match your search or selected status.
                    </p>
                </div>
            `;
            return;
        }

        applicants.forEach(applicant => {
            const card = document.createElement("article");

            card.className = "applicant-card";
            card.dataset.applicationId = applicant.id;

            const name =
                applicant.applicant_name ||
                applicant.seeker_username ||
                "Unknown Applicant";

            const initial = name.charAt(0).toUpperCase();

            const status = applicant.status || "PENDING";
            const matchPercentage = Number(
    applicant.match_percentage || 0
);

const matchedSkills = applicant.matched_skills || [];
const missingSkills = applicant.missing_skills || [];
            const age = applicant.applicant_age !== null &&
                        applicant.applicant_age !== undefined
                ? `${applicant.applicant_age} years`
                : "Not specified";

            const experience =
                applicant.experience_years !== null &&
                applicant.experience_years !== undefined
                    ? `${applicant.experience_years} years`
                    : "Not specified";

            const coverLetter = applicant.cover_letter
                ? applicant.cover_letter
                : "No cover letter provided.";

            card.innerHTML = `
                <div class="applicant-card-main">

                    <div class="applicant-avatar">
                        ${escapeHTML(initial)}
                    </div>

                    <div class="applicant-information">

                        <div class="applicant-name-row">
                            <h3>${escapeHTML(name)}</h3>

                            <span class="application-status ${status.toLowerCase()}">
                                ${escapeHTML(formatStatus(status))}
                            </span>
                        </div>

                        <p class="applicant-username">
                            @${escapeHTML(applicant.seeker_username || "unknown")}
                        </p>

                        <div class="applicant-meta">
                            <span>Age: ${escapeHTML(age)}</span>
                            <span>Experience: ${escapeHTML(experience)}</span>
                            <span>Applied: ${escapeHTML(formatDate(applicant.applied_at))}</span>
                        </div>

                        <div class="applicant-match-section">

    <div class="applicant-match-heading">
        <span>Job Match</span>
        <strong>${matchPercentage.toFixed(1)}%</strong>
    </div>

    <div class="applicant-match-track">
        <div
            class="applicant-match-fill"
            style="width: ${Math.min(100, Math.max(0, matchPercentage))}%">
        </div>
    </div>

    <div class="applicant-match-breakdown">
        <span>Skills: ${Number(applicant.skill_match_percentage || 0).toFixed(1)}%</span>
        <span>Experience: ${Number(applicant.experience_match_percentage || 0).toFixed(1)}%</span>
        <span>CV Similarity: ${Number(applicant.tfidf_similarity_percentage || 0).toFixed(1)}%</span>
    </div>

    <div class="applicant-skills-match">
        <p>
            <strong>Matched skills:</strong>
            ${matchedSkills.length
                ? matchedSkills.map(skill => escapeHTML(skill)).join(", ")
                : "None"}
        </p>

        <p>
            <strong>Missing skills:</strong>
            ${missingSkills.length
                ? missingSkills.map(skill => escapeHTML(skill)).join(", ")
                : "None"}
        </p>
    </div>

</div>

<p class="applicant-cover-letter">
    ${escapeHTML(coverLetter)}
</p>

                    </div>

                </div>

                <div class="applicant-card-action">
                    <span>View Profile →</span>
                </div>
            `;

            applicantsList.appendChild(card);
        });
    }

    // =========================================
    // 10. SEARCH AND FILTER
    // =========================================

    function filterApplicants() {
    const searchValue =
        applicantSearch.value.trim().toLowerCase();

    const statusValue = applicantStatusFilter.value;
    const sortValue = applicantSort.value;

    const filteredApplicants = allApplicants.filter(applicant => {

        const name = (
            applicant.applicant_name || ""
        ).toLowerCase();

        const username = (
            applicant.seeker_username || ""
        ).toLowerCase();

        const matchesSearch =
            name.includes(searchValue) ||
            username.includes(searchValue);

        const matchesStatus =
            statusValue === "ALL" ||
            applicant.status === statusValue;

        return matchesSearch && matchesStatus;
    });

    if (sortValue === "match") {
        filteredApplicants.sort(
            (a, b) =>
                (b.match_percentage || 0) -
                (a.match_percentage || 0)
        );
    } else if (sortValue === "newest") {
        filteredApplicants.sort(
            (a, b) =>
                new Date(b.applied_at) -
                new Date(a.applied_at)
        );
    } else if (sortValue === "oldest") {
        filteredApplicants.sort(
            (a, b) =>
                new Date(a.applied_at) -
                new Date(b.applied_at)
        );
    }

    displayApplicants(filteredApplicants);
}

    // =========================================
    // 11. APPLICANT CARD CLICK
    // =========================================

    applicantsList.addEventListener("click", event => {
        const card = event.target.closest(".applicant-card");

        if (!card) return;

        const applicationId = card.dataset.applicationId;

        window.location.href =
            `applicant-details.html?application=${applicationId}&job=${jobId}`;
    });
applicantSort.addEventListener("change", filterApplicants);
applicantStatusFilter.addEventListener("change", filterApplicants);
    // =========================================
    // 12. LOAD JOB AND APPLICANTS
    // =========================================

    async function loadApplicants() {
        applicantsList.innerHTML = `
            <div class="applicants-loading">
                Loading applications...
            </div>
        `;

        try {

            // First verify that this job belongs to the provider.
            const jobResponse = await fetch(
                `${API_URL}/api/jobs/${jobId}/`,
                {
                    headers: {
                        "Authorization": `Token ${token}`
                    }
                }
            );

            if (jobResponse.status === 401) {
                throw new Error("SESSION_EXPIRED");
            }

            if (!jobResponse.ok) {
                throw new Error("Unable to access this job.");
            }

            const job = await jobResponse.json();

            if (Number(job.provider) !== userId) {
                throw new Error(
                    "You are not authorized to view applicants for this job."
                );
            }

            // Display selected job information.
            jobTitle.textContent = job.title;

            jobMeta.textContent = [
                job.company_name,
                job.location,
                job.employment_type
                    ? job.employment_type.replaceAll("_", " ")
                    : null
            ].filter(Boolean).join(" • ");

            // Fetch applicants belonging to this job.
            const response = await fetch(
                `${API_URL}/api/applications/job/${jobId}/`,
                {
                    headers: {
                        "Authorization": `Token ${token}`
                    }
                }
            );

            if (response.status === 401) {
                throw new Error("SESSION_EXPIRED");
            }

            if (!response.ok) {
                throw new Error("Unable to load applicants.");
            }

            const data = await response.json();

            if (!Array.isArray(data)) {
                throw new Error("Unexpected applicants API response.");
            }

            allApplicants = data;

            updateStatistics();
            filterApplicants();

            console.log("Applicants loaded:", allApplicants);

        } catch (error) {

            console.error("Applicants loading failed:", error);

            if (error.message === "SESSION_EXPIRED") {
                showMessage(
                    "Your session has expired. Please log in again.",
                    "error"
                );

                setTimeout(() => {
                    window.location.href = "../../index.html";
                }, 1500);

                return;
            }

            jobTitle.textContent = "Unable to load job";
            jobMeta.textContent = "";

            applicantsList.innerHTML = `
                <div class="applicants-error">
                    ${escapeHTML(error.message)}
                </div>
            `;
        }
    }

    // =========================================
    // 13. INITIALIZE
    // =========================================

    loadApplicants();

    console.log("Applicants page initialized.");
}
