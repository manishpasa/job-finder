
const API_URL = "http://127.0.0.1:8000";

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

let cvData = {
    profile: {},
    education: [],
    experience: [],
    skills: [],
    certifications: []
};

let currentTemplate = "classic";

document.addEventListener("DOMContentLoaded", initializeCV);


// =========================================
// INITIALIZATION
// =========================================

async function initializeCV() {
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

    document.getElementById("downloadCVButton")
        .addEventListener("click", downloadCV);

    document.querySelectorAll("[data-template]").forEach(button => {
        button.addEventListener("click", () => {
            selectTemplate(button.dataset.template);
        });
    });

    await loadCVData();
}


// =========================================
// API HELPER
// =========================================

async function fetchAPI(endpoint) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        method: "GET",
        headers: {
            Authorization: `Token ${token}`
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail || `Unable to load ${endpoint} (${response.status}).`
        );
    }

    return data;
}

function getArray(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.results)) return data.results;
    return [];
}


// =========================================
// LOAD CV DATA
// =========================================

async function loadCVData() {
    updateStatus("Loading your CV...");

    try {
        const [
            account,
            profile,
            education,
            experience,
            skills,
            certifications
        ] = await Promise.all([
            fetchAPI("/api/accounts/me/"),
            fetchAPI("/api/accounts/profile/seeker/"),
            fetchAPI("/api/cv/education/"),
            fetchAPI("/api/cv/experience/"),
            fetchAPI("/api/cv/skills/"),
            fetchAPI("/api/cv/certifications/")
        ]);

        cvData = {
            profile: buildPersonalProfile(account, profile),
            education: getArray(education),
            experience: getArray(experience),
            skills: getArray(skills),
            certifications: getArray(certifications)
        };

        renderPersonalInformation();
        renderEducation();
        renderExperience();
        renderSkills();
        renderCertifications();

        updateCompletion();
        renderPreview();

        document.getElementById("downloadCVButton").disabled = false;

        updateStatus("Synced with your profile");

    } catch (error) {
        console.error("CV loading error:", error);

        updateStatus("Unable to load your CV");

        document.getElementById("cvPreview").innerHTML = `
            <div class="cv-record-empty">
                ${escapeHTML(error.message)}
                <br><br>
                Please refresh the page and try again.
            </div>
        `;

        document.getElementById("cvCompletionMessage").textContent =
            "Unable to calculate completion.";
    }
}


// =========================================
// PERSONAL PROFILE
// =========================================

function buildPersonalProfile(account, profile) {
    const fullName = [
        profile.first_name,
        profile.middle_name,
        profile.last_name
    ].filter(Boolean).join(" ");

    const address = [
        profile.address,
        profile.city_tole,
        profile.municipality,
        profile.district
    ].filter(Boolean).join(", ");

    return {
        full_name: fullName || account.username || username,
        professional_title: profile.headline || "",
        email: account.email || "",
        phone: profile.phone || "",
        address: address,
        objective: profile.career_objective || ""
    };
}

function renderPersonalInformation() {
    const profile = cvData.profile;

    document.getElementById("cvFullName").value =
        profile.full_name;

    document.getElementById("cvProfessionalTitle").value =
        profile.professional_title;

    document.getElementById("cvEmail").value =
        profile.email;

    document.getElementById("cvPhone").value =
        profile.phone;

    document.getElementById("cvAddress").value =
        profile.address;

    document.getElementById("cvObjective").value =
        profile.objective;
}


// =========================================
// EDUCATION
// =========================================

function renderEducation() {
    const container = document.getElementById("cvEducationEditor");

    if (!cvData.education.length) {
        container.innerHTML = emptyState(
            "No education records found. Add education through your Profile page."
        );
        return;
    }

    container.innerHTML = cvData.education.map(item => `
        <div class="cv-record-item">
            <strong>${escapeHTML(item.degree)}</strong>
            <p>${escapeHTML(item.institution)}</p>
            <p>
                ${escapeHTML(item.field_of_study || "")}
                ${item.start_year ? ` · ${escapeHTML(item.start_year)}` : ""}
                ${item.end_year ? ` – ${escapeHTML(item.end_year)}` : ""}
            </p>
            ${item.grade ? `<p>Grade: ${escapeHTML(item.grade)}</p>` : ""}
        </div>
    `).join("");
}


// =========================================
// WORK EXPERIENCE
// =========================================

function renderExperience() {
    const container = document.getElementById("cvExperienceEditor");

    if (!cvData.experience.length) {
        container.innerHTML = emptyState(
            "No work experience found. Add experience through your Profile page."
        );
        return;
    }

    container.innerHTML = cvData.experience.map(item => `
        <div class="cv-record-item">
            <strong>${escapeHTML(item.job_title)}</strong>
            <p>${escapeHTML(item.company)}</p>
            <p>
                ${escapeHTML(item.employment_type || "")}
                ${item.location ? ` · ${escapeHTML(item.location)}` : ""}
            </p>
            <p>
                ${formatDate(item.start_date)}
                –
                ${item.is_current ? "Present" : formatDate(item.end_date)}
            </p>
        </div>
    `).join("");
}


// =========================================
// SKILLS
// =========================================

function renderSkills() {
    const container = document.getElementById("cvSkillsEditor");

    if (!cvData.skills.length) {
        container.innerHTML = emptyState(
            "No skills found. Add skills through your Profile page."
        );
        return;
    }

    container.innerHTML = cvData.skills.map(item => `
        <div class="cv-record-item">
            <strong>${escapeHTML(item.name)}</strong>
            <p>${escapeHTML(item.proficiency || "Not specified")}</p>
        </div>
    `).join("");
}


// =========================================
// CERTIFICATIONS
// =========================================

function renderCertifications() {
    const container = document.getElementById("cvCertificationEditor");

    if (!cvData.certifications.length) {
        container.innerHTML = emptyState(
            "No certifications found. Add certifications through your Profile page."
        );
        return;
    }

    container.innerHTML = cvData.certifications.map(item => `
        <div class="cv-record-item">
            <strong>${escapeHTML(item.name)}</strong>
            <p>${escapeHTML(item.issuing_organization)}</p>
            ${item.issue_date
                ? `<p>Issued: ${formatDate(item.issue_date)}</p>`
                : ""}
            ${item.credential_id
                ? `<p>Credential ID: ${escapeHTML(item.credential_id)}</p>`
                : ""}
        </div>
    `).join("");
}


// =========================================
// COMPLETION CALCULATION
// =========================================

function updateCompletion() {
    const profile = cvData.profile;

    const checks = [
        Boolean(profile.full_name),
        Boolean(profile.professional_title),
        Boolean(profile.email),
        Boolean(profile.phone),
        Boolean(profile.address),
        Boolean(profile.objective),
        cvData.education.length > 0,
        cvData.experience.length > 0,
        cvData.skills.length > 0,
        cvData.certifications.length > 0
    ];

    const completed = checks.filter(Boolean).length;
    const percentage = Math.round(
        (completed / checks.length) * 100
    );

    document.getElementById("cvCompletion").textContent =
        `${percentage}%`;

    document.getElementById("cvProgressFill").style.width =
        `${percentage}%`;

    let message = "Start completing your profile to build your CV.";

    if (percentage === 100) {
        message = "Excellent! All CV sections are complete.";
    } else if (percentage >= 70) {
        message = "Your CV is looking good. Complete the remaining sections.";
    } else if (percentage >= 40) {
        message = "Good progress! Keep adding information.";
    }

    document.getElementById("cvCompletionMessage").textContent =
        message;
}


// =========================================
// TEMPLATE SELECTION
// =========================================

function selectTemplate(template) {
    const allowedTemplates = ["classic", "modern", "minimal"];

    if (!allowedTemplates.includes(template)) return;

    currentTemplate = template;

    document.querySelectorAll("[data-template]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.template === template
        );
    });

    renderPreview();
}


// =========================================
// LIVE CV PREVIEW
// =========================================

function renderPreview() {
    const profile = cvData.profile;
    const preview = document.getElementById("cvPreview");

    preview.className = `cv-paper ${currentTemplate}`;

    preview.innerHTML = `
        <header class="cv-document-header">
            <h1>${escapeHTML(profile.full_name || "Your Name")}</h1>

            ${profile.professional_title
                ? `<h2>${escapeHTML(profile.professional_title)}</h2>`
                : ""}

            <div class="cv-contact">
                ${profile.email ? `<span>${escapeHTML(profile.email)}</span>` : ""}
                ${profile.phone ? `<span>${escapeHTML(profile.phone)}</span>` : ""}
                ${profile.address ? `<span>${escapeHTML(profile.address)}</span>` : ""}
            </div>
        </header>

        ${profile.objective ? `
            <section class="cv-document-section cv-section-summary">
    <h3>Professional Summary</h3>
                <p>${escapeHTML(profile.objective)}</p>
            </section>
        ` : ""}

        ${this.renderEducationPreview()}

        ${this.renderExperiencePreview()}

        ${this.renderSkillsPreview()}

        ${this.renderCertificationPreview()}
    `;
}


// =========================================
// PREVIEW SECTIONS
// =========================================

function renderEducationPreview() {
    if (!cvData.education.length) return "";

    return `
        <section class="cv-document-section cv-section-education">
            <h3>Education</h3>

            ${cvData.education.map(item => `
                <div class="cv-document-item">
                    <h4>${escapeHTML(item.degree)}</h4>
                    <p>${escapeHTML(item.institution)}</p>
                    <p>
                        ${escapeHTML(item.field_of_study || "")}
                        ${item.start_year ? ` · ${escapeHTML(item.start_year)}` : ""}
                        ${item.end_year ? ` – ${escapeHTML(item.end_year)}` : ""}
                    </p>
                    ${item.grade ? `<p>Grade: ${escapeHTML(item.grade)}</p>` : ""}
                    ${item.description
                        ? `<p>${escapeHTML(item.description)}</p>`
                        : ""}
                </div>
            `).join("")}
        </section>
    `;
}

function renderExperiencePreview() {
    if (!cvData.experience.length) return "";

    return `
        <section class="cv-document-section cv-section-experience">
            <h3>Work Experience</h3>

            ${cvData.experience.map(item => `
                <div class="cv-document-item">
                    <h4>${escapeHTML(item.job_title)}</h4>
                    <p>
                        ${escapeHTML(item.company)}
                        ${item.location ? ` · ${escapeHTML(item.location)}` : ""}
                    </p>
                    <p>
                        ${formatDate(item.start_date)}
                        –
                        ${item.is_current ? "Present" : formatDate(item.end_date)}
                    </p>
                    ${item.description
                        ? `<p>${escapeHTML(item.description)}</p>`
                        : ""}
                </div>
            `).join("")}
        </section>
    `;
}

function renderSkillsPreview() {
    if (!cvData.skills.length) return "";

    return `
        <section class="cv-document-section cv-section-skills">
            <h3>Skills</h3>

            <ul class="cv-document-skills">
                ${cvData.skills.map(item => `
                    <li>
                        ${escapeHTML(item.name)}
                        ${item.proficiency
                            ? ` — ${escapeHTML(item.proficiency)}`
                            : ""}
                    </li>
                `).join("")}
            </ul>
        </section>
    `;
}

function renderCertificationPreview() {
    if (!cvData.certifications.length) return "";

    return `
        <section class="cv-document-section cv-section-certifications">
            <h3>Certifications</h3>

            ${cvData.certifications.map(item => `
                <div class="cv-document-item">
                    <h4>${escapeHTML(item.name)}</h4>
                    <p>${escapeHTML(item.issuing_organization)}</p>
                    ${item.issue_date
                        ? `<p>Issued: ${formatDate(item.issue_date)}</p>`
                        : ""}
                    ${item.credential_id
                        ? `<p>Credential ID: ${escapeHTML(item.credential_id)}</p>`
                        : ""}
                    ${item.credential_url
                        ? `<p><a href="${escapeHTML(item.credential_url)}">${escapeHTML(item.credential_url)}</a></p>`
                        : ""}
                </div>
            `).join("")}
        </section>
    `;
}


// =========================================
// PDF DOWNLOAD
// =========================================

function downloadCV() {
    if (!cvData.profile.full_name) {
        alert("Please complete your personal information first.");
        return;
    }

    const preview = document.getElementById("cvPreview");

    if (!preview || !preview.innerHTML.trim()) {
        alert("Your CV preview is not ready yet.");
        return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to download your CV.");
        return;
    }

    const stylesheet = new URL(
        "../../css/seeker/my-cv.css",
        window.location.href
    ).href;

    const cvClone = preview.cloneNode(true);

    cvClone.removeAttribute("id");
    cvClone.classList.add("cv-print-document");

    printWindow.document.open();

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">

            <title>${escapeHTML(cvData.profile.full_name)} - CV</title>

            <link rel="stylesheet" href="${stylesheet}">

            <style>
                @page {
                    size: A4;
                    margin: 14mm;
                }

                html,
                body {
                    margin: 0 !important;
                    padding: 0 !important;
                    width: 100% !important;
                    min-height: 0 !important;
                    height: auto !important;
                    background: white !important;
                }

                body {
                    display: block !important;
                    overflow: visible !important;
                }
            .cv-print-document,
.cv-print-document * {
    visibility: visible !important;
}
                .cv-print-document {
                    display: block !important;
                    position: static !important;
                    width: 100% !important;
                    min-height: 0 !important;
                    height: auto !important;
                    max-height: none !important;
                    margin: 0 !important;
                    padding: 0 !important;
                    overflow: visible !important;
                    box-shadow: none !important;
                    background: white !important;
                }

                .cv-print-document.modern {
                    display: grid !important;
                    grid-template-columns: 1.5fr 0.85fr;
                    align-content: start;
                    gap: 12px;
                }

                .cv-print-document.modern .cv-document-header {
                    grid-column: 1 / -1;
                    margin: 0 0 15px !important;
                }

                .cv-print-document.classic,
                .cv-print-document.minimal {
                    display: block !important;
                }

                .cv-print-document .cv-document-item {
                    break-inside: avoid;
                }

                .cv-print-document a {
                    color: inherit !important;
                    text-decoration: none !important;
                }

                * {
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                }

                @media screen {
                    body {
                        max-width: 210mm;
                        margin: 25px auto !important;
                        padding: 20px !important;
                        box-shadow: 0 0 15px rgba(0,0,0,0.1);
                    }
                }
            </style>
        </head>

        <body>
            ${cvClone.outerHTML}
        </body>
        </html>
    `);

    printWindow.document.close();

    printWindow.onload = () => {
        setTimeout(() => {
            printWindow.focus();
            printWindow.print();
        }, 500);
    };

    printWindow.onafterprint = () => {
        printWindow.close();
    };
}

// =========================================
// HELPERS
// =========================================

function emptyState(message) {
    return `
        <div class="cv-record-empty">
            ${escapeHTML(message)}
        </div>
    `;
}

function updateStatus(message) {
    document.getElementById("cvSaveStatus").textContent = message;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function formatDate(value) {
    if (!value) return "";

    const date = new Date(`${value}T00:00:00`);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en", {
        year: "numeric",
        month: "short"
    });
}
