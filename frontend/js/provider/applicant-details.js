
const API_URL = "http://127.0.0.1:8000";

// =========================================
// 1. AUTHENTICATION AND URL PARAMETERS
// =========================================

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

const params = new URLSearchParams(window.location.search);

const applicationId = Number(params.get("application"));
const jobId = Number(params.get("job"));



// =========================================
// 2. ELEMENTS
// =========================================

const detailsMessage = document.getElementById("detailsMessage");
const detailsContent = document.getElementById("applicantDetailsContent");

const statusElement = document.getElementById("applicationStatus");

const shortlistButton = document.getElementById("shortlistButton");
const rejectButton = document.getElementById("rejectButton");
const hireButton = document.getElementById("hireButton");

let applicant = null;
let isUpdating = false;

// =========================================
// 3. SAFE HTML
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
// 4. FORMATTING
// =========================================

function formatDate(value) {
    if (!value) return "Not provided";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not provided";
    }

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function formatStatus(status) {
    const labels = {
        PENDING: "Pending",
        SHORTLISTED: "Shortlisted",
        REJECTED: "Rejected",
        HIRED: "Hired"
    };

    return labels[status] || status || "Unknown";
}

function formatValue(value) {
    if (value === null || value === undefined || value === "") {
        return "Not provided";
    }

    if (typeof value === "boolean") {
        return value ? "Yes" : "No";
    }

    return String(value);
}

// =========================================
// 5. PAGE MESSAGES
// =========================================

function showPageError(message) {
    detailsMessage.textContent = message;
    detailsMessage.className = "details-message error";
    detailsContent.hidden = true;
}

function showPageMessage(message, type = "") {
    detailsMessage.textContent = message;
    detailsMessage.className = "details-message";

    if (type) {
        detailsMessage.classList.add(type);
    }
}

// =========================================
// 6. INFORMATION GRID
// =========================================

function renderInformation(containerId, fields) {
    const container = document.getElementById(containerId);

    container.innerHTML = fields.map(([label, value]) => `
        <div class="information-item">
            <span>${escapeHTML(label)}</span>
            <strong>${escapeHTML(formatValue(value))}</strong>
        </div>
    `).join("");
}

// =========================================
// 7. EDUCATION
// =========================================

function renderEducation(items) {
    const container = document.getElementById("educationList");

    if (!items.length) {
        container.innerHTML = `
            <p class="record-empty">No education information provided.</p>
        `;
        return;
    }

    container.innerHTML = items.map(item => `
        <article class="record-card">
            <h3>${escapeHTML(item.degree)}</h3>

            <p class="record-subtitle">
                ${escapeHTML(item.institution)}
                ${item.field_of_study
                    ? ` • ${escapeHTML(item.field_of_study)}`
                    : ""}
            </p>

            <p class="record-date">
                ${escapeHTML(item.start_year || "—")}
                –
                ${escapeHTML(item.end_year || "Present")}
            </p>

            <p class="record-subtitle">
                Grade: ${escapeHTML(item.grade || "Not provided")}
            </p>

            ${item.description ? `
                <p class="record-description">
                    ${escapeHTML(item.description)}
                </p>
            ` : ""}
        </article>
    `).join("");
}

// =========================================
// 8. WORK EXPERIENCE
// =========================================

function renderExperience(items) {
    const container = document.getElementById("experienceList");

    if (!items.length) {
        container.innerHTML = `
            <p class="record-empty">No work experience provided.</p>
        `;
        return;
    }

    container.innerHTML = items.map(item => `
        <article class="record-card">
            <h3>${escapeHTML(item.job_title)}</h3>

            <p class="record-subtitle">
                ${escapeHTML(item.company)}
                ${item.location
                    ? ` • ${escapeHTML(item.location)}`
                    : ""}
            </p>

            <p class="record-date">
                ${escapeHTML(formatDate(item.start_date))}
                –
                ${item.is_current
                    ? "Present"
                    : escapeHTML(formatDate(item.end_date))}
            </p>

            <p class="record-subtitle">
                ${escapeHTML(item.employment_type || "Employment type not specified")}
            </p>

            ${item.description ? `
                <p class="record-description">
                    ${escapeHTML(item.description)}
                </p>
            ` : ""}
        </article>
    `).join("");
}

// =========================================
// 9. SKILLS
// =========================================

function renderSkills(items) {
    const container = document.getElementById("skillsList");

    if (!items.length) {
        container.innerHTML = `
            <p class="record-empty">No professional skills provided.</p>
        `;
        return;
    }

    container.innerHTML = items.map(item => `
        <span class="candidate-skill">
            ${escapeHTML(item.name)}
        </span>
    `).join("");
}

// =========================================
// 10. CERTIFICATIONS
// =========================================

function renderCertifications(items) {
    const container = document.getElementById("certificationList");

    if (!items.length) {
        container.innerHTML = `
            <p class="record-empty">No certifications provided.</p>
        `;
        return;
    }

    container.innerHTML = items.map(item => `
        <article class="record-card">
            <h3>${escapeHTML(item.name)}</h3>

            <p class="record-subtitle">
                ${escapeHTML(item.issuing_organization)}
            </p>

            <p class="record-date">
                Issued: ${escapeHTML(formatDate(item.issue_date))}
                ${item.expiry_date
                    ? ` • Expires: ${escapeHTML(formatDate(item.expiry_date))}`
                    : ""}
            </p>

            ${item.credential_id ? `
                <p class="record-subtitle">
                    Credential ID: ${escapeHTML(item.credential_id)}
                </p>
            ` : ""}

            ${item.credential_url ? `
                <p>
                    <a href="${escapeHTML(item.credential_url)}"
                       target="_blank"
                       rel="noopener noreferrer">
                        View Credential
                    </a>
                </p>
            ` : ""}
        </article>
    `).join("");
}

// =========================================
// 11. UPDATE APPLICATION STATUS DISPLAY
// =========================================

function renderStatus(status) {
    statusElement.textContent = formatStatus(status);

    statusElement.className =
        `application-status ${String(status).toLowerCase()}`;

    shortlistButton.disabled =
        status === "SHORTLISTED" || status === "HIRED";

    rejectButton.disabled =
        status === "REJECTED" || status === "HIRED";

    hireButton.disabled =
        status === "HIRED" || status === "REJECTED";
}

// =========================================
// 12. RENDER APPLICANT DETAILS
// =========================================

function renderApplicant(data) {
    applicant = data;

    const personal = data.personal_info || {};
    const cv = data.cv_profile || {};

    const name =
        data.applicant_name ||
        data.applicant_username ||
        "Applicant";

    document.getElementById("candidateName").textContent = name;

    document.getElementById("candidateAvatar").textContent =
        name.charAt(0).toUpperCase();

    document.getElementById("candidateHeadline").textContent =
        cv.professional_title ||
        personal.headline ||
        "No professional headline provided";

    document.getElementById("candidateLocation").textContent = [
        personal.city_tole,
        personal.municipality,
        personal.district
    ].filter(Boolean).join(", ") || personal.address || "Location not provided";

    document.getElementById("applicationDate").textContent =
        `Applied on ${formatDate(data.applied_at)}`;

    renderStatus(data.status);

    renderInformation("personalInformation", [
        ["Full Name", name],
        ["Age", data.applicant_age !== null ? `${data.applicant_age} years` : null],
        ["Gender", personal.gender],
        ["Marital Status", personal.marital_status],
        ["Fresher", personal.is_fresher],
        ["Total Experience", personal.total_experience_years !== undefined
            ? `${personal.total_experience_years} years`
            : null]
    ]);

    renderInformation("contactInformation", [
        ["Email", data.applicant_email],
        ["Phone", personal.phone || cv.phone],
        ["Address", personal.address || cv.address],
        ["Username", data.applicant_username]
    ]);

    const objective =
        personal.career_objective ||
        cv.career_objective ||
        "";

    document.getElementById("careerObjective").textContent =
        objective || "No career objective provided.";

    renderEducation(data.education || []);
    renderExperience(data.experience || []);
    renderSkills(data.skills || []);
    renderCertifications(data.certifications || []);

    document.getElementById("appliedJobTitle").textContent =
        data.job_title || "Not available";

    document.getElementById("appliedCompany").textContent =
        data.company_name || "Not available";

    document.getElementById("coverLetter").textContent =
        data.cover_letter || "No cover letter provided.";

    detailsContent.hidden = false;
    detailsMessage.style.display = "none";
}

// =========================================
// 13. LOAD APPLICANT DETAILS
// =========================================

async function loadApplicantDetails() {
    showPageMessage("Loading applicant details...");

    try {
        const response = await fetch(
            `${API_URL}/api/applications/detail/${applicationId}/`,
            {
                headers: {
                    "Authorization": `Token ${token}`
                }
            }
        );

        if (response.status === 401) {
            throw new Error("SESSION_EXPIRED");
        }

        if (response.status === 404) {
            throw new Error(
                "Applicant not found or you are not authorized to view this application."
            );
        }

        if (!response.ok) {
            throw new Error("Unable to load applicant details.");
        }

        const data = await response.json();

        if (Number(data.job) !== jobId) {
            throw new Error("The applicant does not belong to the selected job.");
        }

        renderApplicant(data);

    } catch (error) {
        console.error("Applicant details error:", error);

        if (error.message === "SESSION_EXPIRED") {
            showPageError("Your session has expired. Please log in again.");

            setTimeout(() => {
                window.location.href = "../../index.html";
            }, 1500);

            return;
        }

        showPageError(error.message);
    }
}

// =========================================
// 14. UPDATE APPLICATION STATUS
// =========================================

async function updateApplicationStatus(newStatus) {
    if (isUpdating || !applicant) return;

    if (applicant.status === newStatus) return;

    const confirmationMessages = {
        SHORTLISTED: "Add this applicant to your shortlist?",
        REJECTED: "Are you sure you want to reject this applicant?",
        HIRED: "Confirm that you want to mark this applicant as hired?"
    };

    if (!window.confirm(confirmationMessages[newStatus])) {
        return;
    }

    isUpdating = true;

    const buttons = [
        shortlistButton,
        rejectButton,
        hireButton
    ];

    buttons.forEach(button => button.disabled = true);

    try {
        const response = await fetch(
            `${API_URL}/api/applications/${applicationId}/status/`,
            {
                method: "PATCH",
                headers: {
                    "Authorization": `Token ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        if (response.status === 401) {
            throw new Error("SESSION_EXPIRED");
        }

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));

            throw new Error(
                errorData.detail ||
                errorData.status?.[0] ||
                "Unable to update application status."
            );
        }

        applicant.status = newStatus;

        renderStatus(newStatus);

        showPageMessage(
            `Application status updated to ${formatStatus(newStatus)}.`,
            "success"
        );

    } catch (error) {
        console.error("Status update failed:", error);

        if (error.message === "SESSION_EXPIRED") {
            showPageError("Your session has expired. Please log in again.");

            setTimeout(() => {
                window.location.href = "../../index.html";
            }, 1500);

            return;
        }

        showPageMessage(error.message, "error");

        renderStatus(applicant.status);

    } finally {
        isUpdating = false;

        if (applicant) {
            renderStatus(applicant.status);
        }
    }
}

// =========================================
// 15. INITIALIZE PAGE
// =========================================

function initializePage() {
    document.getElementById("topUsername").textContent = username;

    document.getElementById("userAvatar").textContent =
        username.charAt(0).toUpperCase();

    document.getElementById("backToApplicants").addEventListener(
        "click",
        () => {
            window.location.href = `applicants.html?job=${jobId}`;
        }
    );

    shortlistButton.addEventListener("click", () => {
        updateApplicationStatus("SHORTLISTED");
    });

    rejectButton.addEventListener("click", () => {
        updateApplicationStatus("REJECTED");
    });

    hireButton.addEventListener("click", () => {
        updateApplicationStatus("HIRED");
    });

    loadApplicantDetails();
}
// =========================================
// 16. START APPLICATION
// =========================================

if (!token || !username) {
    window.location.href = "../../index.html";
} else if (role !== "JOB_PROVIDER") {
    window.location.href = role === "JOB_SEEKER"
        ? "../seeker/dashboard.html"
        : "../../index.html";
} else if (
    !Number.isInteger(applicationId) ||
    applicationId < 1 ||
    !Number.isInteger(jobId) ||
    jobId < 1
) {
    showPageError("Invalid applicant or job selection.");
} else {
    initializePage();
}