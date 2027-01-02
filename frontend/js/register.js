
const API_URL = "http://127.0.0.1:8001";

// Registration data remains in memory until final submission.
const registrationData = {
    account: {},
    company: {},
    personal: {},
    education: [],
    experience: [],
    skills: [],
    certifications: []
};

const signupContainer = document.querySelector(".signup-container");

let editingEducationIndex = null;
let editingExperienceIndex = null;
let editingCertificationIndex = null;

/* =========================================
   NEPAL DISTRICT & MUNICIPALITY DROPDOWNS
========================================= */

async function initializeLocationDropdowns() {
    const districtSelect = document.getElementById("district");
    const municipalitySelect = document.getElementById("municipality");

    if (!districtSelect || !municipalitySelect) return;

    try {
        const response = await fetch("../data/nepal-municipalities.json");

        if (!response.ok) {
            throw new Error("Could not load Nepal location data.");
        }

        const provinceData = await response.json();

        // Collect all districts from every province.
        const allDistricts = [];

        Object.values(provinceData).forEach(province => {
            province.districts.forEach(district => {
                allDistricts.push(district);
            });
        });

        // Sort districts alphabetically.
        allDistricts.sort((a, b) =>
            a.district_name_english.localeCompare(
                b.district_name_english
            )
        );

        // Populate district dropdown.
        districtSelect.innerHTML = '<option value="">Select District</option>';

        allDistricts.forEach(district => {
            const option = document.createElement("option");

            option.value = district.district_name_english;
            option.textContent = district.district_name_english;

            districtSelect.appendChild(option);
        });

        // Keep municipalities disabled initially.
        municipalitySelect.innerHTML =
            '<option value="">Select Municipality</option>';

        municipalitySelect.disabled = true;

        // Filter municipalities whenever district changes.
        districtSelect.addEventListener("change", function () {
            const selectedDistrict = this.value;

            municipalitySelect.innerHTML =
                '<option value="">Select Municipality</option>';

            if (!selectedDistrict) {
                municipalitySelect.disabled = true;
                return;
            }

            const matchingDistrict = allDistricts.find(
                district =>
                    district.district_name_english === selectedDistrict
            );

            if (!matchingDistrict) {
                municipalitySelect.disabled = true;
                return;
            }

            matchingDistrict.municipalities.forEach(municipality => {
                const option = document.createElement("option");

                option.value = municipality.municipality_name_english;
                option.textContent =
                    `${municipality.municipality_name_english} (${municipality.type})`;

                municipalitySelect.appendChild(option);
            });

            municipalitySelect.disabled = false;
        });

        console.log(
            `Loaded ${allDistricts.length} districts successfully.`
        );

    } catch (error) {
        console.error("Location dropdown error:", error);
        notify("Unable to load district and municipality data. Please refresh the page.");
    }
}

initializeLocationDropdowns();


// ==========================================
// GENERAL HELPERS
// ==========================================

function element(id) {
    return document.getElementById(id);
}

function getValue(id) {
    return element(id).value.trim();
}

function setValue(id, value) {
    element(id).value = value ?? "";
}

function showMessage(message, color = "red") {
    const messageElement = element("message");

    if (messageElement) {
        messageElement.textContent = message;
        messageElement.style.color = color;
    } else {
        alert(message);
    }
}

function notify(message) {
    alert(message);
}

function clearFields(ids) {
    ids.forEach(id => {
        const field = element(id);
        if (!field) return;

        if (field.type === "checkbox") {
            field.checked = false;
        } else {
            field.value = "";
        }
    });
}

function validOptionalUrl(value) {
    const cleanedValue = (value || "").trim();

    // Empty URL fields are allowed.
    if (!cleanedValue) return true;

    try {
        const url = new URL(cleanedValue);

        return (
            ["http:", "https:"].includes(url.protocol) &&
            url.hostname.includes(".") &&
            !url.hostname.startsWith(".") &&
            !url.hostname.endsWith(".")
        );
    } catch {
        return false;
    }
}

function goToScreen(screenId) {
    const target = element(screenId);

    if (!target) {
        console.error("Screen not found:", screenId);
        return;
    }

    document.querySelectorAll(".registration-screen").forEach(screen => {
        screen.classList.remove("active");
    });

    target.classList.add("active");

    signupContainer.classList.toggle(
        "details-mode",
        screenId !== "accountScreen"
    );

    if (element("message")) {
        element("message").textContent = "";
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}


// Creates record cards safely without inserting user input as HTML.
function renderRecords(containerId, records, getLines, editCallback, deleteCallback) {
    const container = element(containerId);
    container.replaceChildren();

    if (records.length === 0) {
        const empty = document.createElement("div");
        empty.className = "record-empty";
        empty.textContent = "No records added yet.";
        container.appendChild(empty);
        return;
    }

    records.forEach((record, index) => {
        const item = document.createElement("div");
        item.className = "record-item";

        const details = document.createElement("div");
        details.className = "record-details";

        getLines(record).forEach((line, lineIndex) => {
            const text = document.createElement(
                lineIndex === 0 ? "strong" : "span"
            );

            text.textContent = line;
            details.appendChild(text);
        });

        const actions = document.createElement("div");
        actions.className = "record-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "edit-record";
        editButton.textContent = "Edit";
        editButton.addEventListener("click", () => editCallback(index));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-record";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => deleteCallback(index));

        actions.append(editButton, deleteButton);
        item.append(details, actions);
        container.appendChild(item);
    });
}


// ==========================================
// STEP 1: ACCOUNT
// ==========================================

element("signupForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const email = getValue("email");
    const username = getValue("username");
    const password = element("password").value;
    const confirmPassword = element("confirmPassword").value;

    const selectedRole = document.querySelector(
        'input[name="role"]:checked'
    );

    if (!selectedRole) {
        showMessage("Please select an account type.");
        return;
    }

    if (!email || !username || !password || !confirmPassword) {
        showMessage("Please complete all account fields.");
        return;
    }

    if (password.length < 8) {
        showMessage("Password must contain at least 8 characters.");
        return;
    }

    if (password !== confirmPassword) {
        showMessage("Passwords do not match.");
        return;
    }

    registrationData.account = {
        email,
        username,
        password,
        role: selectedRole.value
    };

    if (selectedRole.value === "JOB_PROVIDER") {
        setValue("companyEmail", email);
        goToScreen("companyScreen");
    } else {
        goToScreen("personalScreen");
    }
});


// ==========================================
// STEP 2A: COMPANY INFORMATION
// ==========================================

function saveCompanyAndContinue() {
    const company = {
        company_name: getValue("companyName"),
        email: getValue("companyEmail"),
        phone: getValue("companyPhone"),
        address: getValue("companyAddress"),
        website: getValue("companyWebsite"),
        social_media_link: getValue("companySocial"),
        company_description: getValue("companyDescription")
    };

    if (!company.company_name || !company.phone || !company.address) {
        notify("Please complete company name, mobile number and address.");
        return;
    }

    if (!validOptionalUrl(company.website) ||
        !validOptionalUrl(company.social_media_link)) {
        notify("Please enter valid website URLs.");
        return;
    }

    registrationData.company = company;

    prepareReview();
    goToScreen("reviewScreen");
}
// ==========================================
// NAME VALIDATION
// ==========================================

function validateRegistrationName(fieldId, errorId) {
    const input = element(fieldId);
    const error = element(errorId);

    const value = input.value.trim();

    // Support Unicode letters, combining marks and normal name separators.
    const validName = /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u;

    if (!value) {
        error.textContent = "This name is required.";
        input.classList.add("input-error");
        return false;
    }

    if (!validName.test(value)) {
        error.textContent = "Enter a valid name without numbers or special characters.";
        input.classList.add("input-error");
        return false;
    }

    error.textContent = "";
    input.classList.remove("input-error");
    return true;
}

function clearRegistrationNameError(fieldId, errorId) {
    const input = element(fieldId);
    const error = element(errorId);

    error.textContent = "";
    input.classList.remove("input-error");
}

// ==========================================
// STEP 2B: PERSONAL INFORMATION
// ==========================================
function savePersonalAndContinue() {

    const firstName = getValue("firstName").trim();
    const middleName = getValue("middleName").trim();
    const lastName = getValue("lastName").trim();

    // Validate names
    const firstNameValid = validateRegistrationName(
        "firstName", "firstNameError"
    );

    const middleNameValid = !middleName ||
        validateRegistrationName("middleName", "middleNameError");

    const lastNameValid = validateRegistrationName(
        "lastName", "lastNameError"
    );

    if (!firstNameValid || !middleNameValid || !lastNameValid) {
        return;
    }

    const personal = {
        first_name: firstName,
        middle_name: middleName,
        last_name: lastName,
        full_name: [firstName, middleName, lastName]
            .filter(Boolean).join(" "),
        district: getValue("district"),
        municipality: getValue("municipality"),
        city_tole: getValue("cityTole"),
        date_of_birth: getValue("dateOfBirth"),
        gender: getValue("gender"),
        phone: getValue("seekerPhone"),
        marital_status: getValue("maritalStatus")
    };

    if (!firstName || !lastName || !personal.district ||
        !personal.municipality || !personal.city_tole ||
        !personal.date_of_birth || !personal.gender || !personal.phone) {
        notify("Please complete all required personal information fields.");
        return;
    }

    if (personal.date_of_birth > new Date().toISOString().slice(0, 10)) {
        notify("Date of birth cannot be in the future.");
        return;
    }

    registrationData.personal = personal;
    goToScreen("educationScreen");
}
// ==========================================
// STEP 3: EDUCATION
// ==========================================

const educationFields = [
    "degree", "institution", "fieldOfStudy",
    "startYear", "endYear", "grade"
];

function resetEducationForm() {
    clearFields(educationFields);
    editingEducationIndex = null;
    element("addEducationButton").textContent = "+ Add Education";
}

function addOrUpdateEducation() {
    const startYear = Number(getValue("startYear"));
    const endYearValue = getValue("endYear");
    const endYear = endYearValue ? Number(endYearValue) : null;

    const education = {
        degree: getValue("degree"),
        institution: getValue("institution"),
        field_of_study: getValue("fieldOfStudy"),
        start_year: startYear,
        end_year: endYear,
        grade: getValue("grade")
    };

    if (!education.degree || !education.institution ||
        !education.field_of_study || !startYear) {
        notify("Please complete degree, institution, field of study and start year.");
        return;
    }

    if (!Number.isInteger(startYear) || startYear < 1950 ||
        startYear > 2100) {
        notify("Please enter a valid education start year.");
        return;
    }

    if (endYear !== null &&
        (!Number.isInteger(endYear) || endYear < startYear || endYear > 2100)) {
        notify("Please enter a valid end year.");
        return;
    }

    if (editingEducationIndex === null) {
        registrationData.education.push(education);
    } else {
        registrationData.education[editingEducationIndex] = education;
    }

    resetEducationForm();
    renderEducation();
}

function renderEducation() {
    renderRecords(
        "educationList",
        registrationData.education,
        record => [
            record.degree.replaceAll("_", " "),
            record.institution,
            record.field_of_study,
            `${record.start_year} - ${record.end_year || "Present"}`
        ],
        editEducation,
        deleteEducation
    );
}

function editEducation(index) {
    const record = registrationData.education[index];

    setValue("degree", record.degree);
    setValue("institution", record.institution);
    setValue("fieldOfStudy", record.field_of_study);
    setValue("startYear", record.start_year);
    setValue("endYear", record.end_year);
    setValue("grade", record.grade);

    editingEducationIndex = index;
    element("addEducationButton").textContent = "Save Changes";

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteEducation(index) {
    if (!confirm("Delete this education record?")) return;

    registrationData.education.splice(index, 1);

    if (editingEducationIndex === index) {
        resetEducationForm();
    } else if (editingEducationIndex !== null &&
               editingEducationIndex > index) {
        editingEducationIndex--;
    }

    renderEducation();
}

element("addEducationButton").addEventListener("click", addOrUpdateEducation);


// ==========================================
// STEP 4: WORK EXPERIENCE
// ==========================================

const experienceFields = [
    "jobTitle", "companyWorked", "employmentType",
    "workStart", "workEnd", "workDescription"
];

function resetExperienceForm() {
    clearFields(experienceFields);
    element("currentlyWorking").checked = false;

    editingExperienceIndex = null;
    element("addExperienceButton").textContent = "+ Add Work Experience";
    element("workEnd").disabled = false;
}

element("currentlyWorking").addEventListener("change", function() {
    element("workEnd").disabled = this.checked;

    if (this.checked) {
        element("workEnd").value = "";
    }
});

function addOrUpdateExperience() {
    const currentlyWorking = element("currentlyWorking").checked;

    const experience = {
        job_title: getValue("jobTitle"),
        company: getValue("companyWorked"),
        employment_type: getValue("employmentType"),
        start_date: getValue("workStart"),
        end_date: currentlyWorking ? null : getValue("workEnd"),
        is_current: currentlyWorking,
        description: getValue("workDescription")
    };

    if (!experience.job_title || !experience.company ||
        !experience.start_date) {
        notify("Please complete job title, company and start date.");
        return;
    }

    if (!currentlyWorking && !experience.end_date) {
        notify("Enter an end date or select currently working.");
        return;
    }

    if (experience.end_date &&
        experience.end_date < experience.start_date) {
        notify("End date cannot be before start date.");
        return;
    }

    if (editingExperienceIndex === null) {
        registrationData.experience.push(experience);
    } else {
        registrationData.experience[editingExperienceIndex] = experience;
    }

    resetExperienceForm();
    renderExperience();
}

function renderExperience() {
    renderRecords(
        "experienceList",
        registrationData.experience,
        record => [
            record.job_title,
            record.company,
            record.employment_type.replaceAll("_", " ") || "Not specified",
            `${record.start_date} - ${record.is_current ? "Present" : record.end_date}`
        ],
        editExperience,
        deleteExperience
    );
}

function editExperience(index) {
    const record = registrationData.experience[index];

    setValue("jobTitle", record.job_title);
    setValue("companyWorked", record.company);
    setValue("employmentType", record.employment_type);
    setValue("workStart", record.start_date);
    setValue("workEnd", record.end_date);
    setValue("workDescription", record.description);

    element("currentlyWorking").checked = record.is_current;
    element("workEnd").disabled = record.is_current;

    editingExperienceIndex = index;
    element("addExperienceButton").textContent = "Save Changes";

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function deleteExperience(index) {
    if (!confirm("Delete this work experience record?")) return;

    registrationData.experience.splice(index, 1);

    if (editingExperienceIndex === index) {
        resetExperienceForm();
    } else if (editingExperienceIndex !== null &&
               editingExperienceIndex > index) {
        editingExperienceIndex--;
    }

    renderExperience();
}

element("addExperienceButton").addEventListener(
    "click",
    addOrUpdateExperience
);

// =========================================
// STEP 5A: SKILLS
// =========================================

let skillCatalogue = [];

// Load the shared skill catalogue.
async function loadSkillCatalogue() {
    try {
        const response = await fetch(
            `${API_URL}/api/cv/skill-catalogue/`
        );

        if (!response.ok) {
            throw new Error("Unable to load skill catalogue.");
        }

        const data = await response.json();

        skillCatalogue = Array.isArray(data)
            ? data
            : data.results || [];

        renderSkillCategories();
        renderSkillResults();

    } catch (error) {
        console.error("Skill catalogue error:", error);

        document.getElementById("skillResults").innerHTML = `
            <div class="skill-placeholder">
                Unable to load skills. Please refresh the page.
            </div>
        `;
    }
}


// Populate category dropdown.
function renderSkillCategories() {
    const select = document.getElementById("skillCategory");

    const categories = [
        ...new Set(
            skillCatalogue
                .map(skill => skill.category)
                .filter(Boolean)
        )
    ].sort();

    select.innerHTML = '<option value="">All Categories</option>';

    categories.forEach(category => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        select.appendChild(option);
    });
}


// Display available skills.
function renderSkillResults() {
    const container = document.getElementById("skillResults");

    const search = document.getElementById("skillSearch")
        .value.trim().toLowerCase();

    const category = document.getElementById("skillCategory").value;

    const selectedIds = registrationData.skills.map(skill =>
        String(skill.catalogue_skill)
    );

    const filtered = skillCatalogue.filter(skill => {
        const matchesSearch =
            skill.name.toLowerCase().includes(search);

        const matchesCategory =
            !category || skill.category === category;

        const notSelected =
            !selectedIds.includes(String(skill.id));

        return matchesSearch && matchesCategory && notSelected;
    }).slice(0, 30);

    container.innerHTML = "";

    if (!filtered.length) {
        container.innerHTML = `
            <div class="skill-placeholder">
                No matching skills found.
            </div>
        `;
        return;
    }

    filtered.forEach(skill => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "skill-option";
        button.textContent = skill.name;

        button.addEventListener("click", () => {
            addSkill(skill);
        });

        container.appendChild(button);
    });
}


// Add selected skill.
function addSkill(skill) {
    const alreadySelected = registrationData.skills.some(item =>
        String(item.catalogue_skill) === String(skill.id)
    );

    if (alreadySelected) return;

    registrationData.skills.push({
        name: skill.name,
        catalogue_skill: skill.id,
        proficiency: ""
    });

    renderSkills();
}


// Remove selected skill.
function removeSkill(skillId) {
    registrationData.skills = registrationData.skills.filter(skill =>
        String(skill.catalogue_skill) !== String(skillId)
    );

    renderSkills();
}


// Display selected skills.
function renderSkills() {
    const container = document.getElementById("selectedSkills");
    const count = document.getElementById("selectedSkillCount");

    count.textContent = `${registrationData.skills.length} selected`;

    container.innerHTML = "";

    if (!registrationData.skills.length) {
        container.innerHTML = `
            <span class="skill-empty">No skills selected yet.</span>
        `;
    } else {
        registrationData.skills.forEach(skill => {
            const chip = document.createElement("span");
            chip.className = "skill-chip";

            const name = document.createElement("span");
            name.textContent = skill.name;

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "skill-chip-remove";
            remove.textContent = "×";
            remove.setAttribute(
                "aria-label",
                `Remove ${skill.name}`
            );

            remove.addEventListener("click", () => {
                removeSkill(skill.catalogue_skill);
            });

            chip.append(name, remove);
            container.appendChild(chip);
        });
    }

    renderSkillResults();
}


// Search and category filters.
element("skillSearch").addEventListener(
    "input",
    renderSkillResults
);

element("skillCategory").addEventListener(
    "change",
    renderSkillResults
);


// Load catalogue when registration page initializes.
loadSkillCatalogue();
// ==========================================
// STEP 5B: CERTIFICATIONS
// ==========================================

const certificationFields = [
    "certName", "certOrganization", "certIssueDate", "certExpiryDate"
];

function resetCertificationForm() {
    clearFields(certificationFields);
    editingCertificationIndex = null;
    element("addCertificationButton").textContent = "+ Add Certification";
}

function addOrUpdateCertification() {
    const certification = {
        name: getValue("certName"),
        issuing_organization: getValue("certOrganization"),
        issue_date: getValue("certIssueDate"),
        expiry_date: getValue("certExpiryDate") || null
    };

    if (!certification.name || !certification.issuing_organization ||
        !certification.issue_date) {
        notify("Please complete certification name, organization and issue date.");
        return;
    }

    if (certification.expiry_date &&
        certification.expiry_date < certification.issue_date) {
        notify("Expiry date cannot be before issue date.");
        return;
    }

    if (editingCertificationIndex === null) {
        registrationData.certifications.push(certification);
    } else {
        registrationData.certifications[editingCertificationIndex] = certification;
    }

    resetCertificationForm();
    renderCertifications();
}

function renderCertifications() {
    renderRecords(
        "certificationList",
        registrationData.certifications,
        record => [
            record.name,
            record.issuing_organization,
            `Issued: ${record.issue_date}`,
            `Expires: ${record.expiry_date || "No expiry date"}`
        ],
        editCertification,
        deleteCertification
    );
}

function editCertification(index) {
    const record = registrationData.certifications[index];

    setValue("certName", record.name);
    setValue("certOrganization", record.issuing_organization);
    setValue("certIssueDate", record.issue_date);
    setValue("certExpiryDate", record.expiry_date);

    editingCertificationIndex = index;
    element("addCertificationButton").textContent = "Save Changes";
}

function deleteCertification(index) {
    if (!confirm("Delete this certification?")) return;

    registrationData.certifications.splice(index, 1);

    if (editingCertificationIndex === index) {
        resetCertificationForm();
    } else if (editingCertificationIndex !== null &&
               editingCertificationIndex > index) {
        editingCertificationIndex--;
    }

    renderCertifications();
}

element("addCertificationButton").addEventListener(
    "click",
    addOrUpdateCertification
);


// ==========================================
// STEP 6: REVIEW
// ==========================================

function prepareReview() {
    const summary = element("reviewSummary");
    summary.replaceChildren();

    function addSection(title, lines) {
        const heading = document.createElement("h3");
        heading.textContent = title;
        heading.style.margin = "22px 0 10px";
        summary.appendChild(heading);

        lines.forEach(line => {
            const paragraph = document.createElement("p");
            paragraph.textContent = line;
            paragraph.style.marginBottom = "7px";
            summary.appendChild(paragraph);
        });
    }

    addSection("Account Information", [
        `Username: ${registrationData.account.username}`,
        `Email: ${registrationData.account.email}`,
        `Account type: ${registrationData.account.role}`
    ]);

    if (registrationData.account.role === "JOB_PROVIDER") {
        const company = registrationData.company;

        addSection("Company Information", [
            `Company: ${company.company_name}`,
            `Email: ${company.email}`,
            `Phone: ${company.phone}`,
            `Address: ${company.address}`,
            `Website: ${company.website || "Not provided"}`,
            `Description: ${company.company_description || "Not provided"}`
        ]);

        return;
    }

    const personal = registrationData.personal;

    addSection("Personal Information", [
        `Name: ${personal.full_name}`,
        `Date of birth: ${personal.date_of_birth}`,
        `Gender: ${personal.gender}`,
        `Phone: ${personal.phone}`,
        `Location: ${personal.city_tole}, ${personal.municipality}, ${personal.district}`,
        `Marital status: ${personal.marital_status || "Not provided"}`
    ]);

    addSection("Education", registrationData.education.length
        ? registrationData.education.map(record =>
            `${record.degree}: ${record.field_of_study} at ${record.institution} (${record.start_year} - ${record.end_year || "Present"})`
        )
        : ["No education records added."]);

    addSection("Work Experience", registrationData.experience.length
        ? registrationData.experience.map(record =>
            `${record.job_title} at ${record.company} (${record.start_date} - ${record.is_current ? "Present" : record.end_date})`
        )
        : ["No work experience added."]);

    addSection("Skills", registrationData.skills.length
        ? registrationData.skills.map(skill => skill.name)
        : ["No skills added."]);

    addSection("Certifications", registrationData.certifications.length
        ? registrationData.certifications.map(record =>
            `${record.name} - ${record.issuing_organization}`
        )
        : ["No certifications added."]);
}

function toggleFresherMode() {
    const fresherCheckbox = document.getElementById("isFresher");
    const experienceArea = document.getElementById("experienceFormArea");

    if (fresherCheckbox.checked) {
        experienceArea.style.display = "none";

        // A fresher should not retain previous experience records.
        registrationData.experience = [];

        renderExperience();
        resetExperienceForm();
    } else {
        experienceArea.style.display = "block";
    }
}



// ==========================================
// FINAL SUBMISSION - BACKEND CONNECTED
// ==========================================

async function submitRegistration() {
    const submitButton = element("finalSubmit");

    if (submitButton.disabled) return;

    const isProvider =
        registrationData.account.role === "JOB_PROVIDER";

    const payload = {
        account: registrationData.account
    };

    if (isProvider) {
        payload.company = registrationData.company;
    } else {
        payload.personal = {
            ...registrationData.personal,
            is_fresher: element("isFresher").checked
        };
        payload.education = registrationData.education;
        payload.experience = registrationData.experience;
        payload.skills = registrationData.skills;
        payload.certifications = registrationData.certifications;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    showMessage("Submitting your registration...", "blue");

    try {
        const response = await fetch(
            `${API_URL}/api/accounts/register/`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            let errorMessage = "Registration failed.";

            if (data && typeof data === "object") {
                errorMessage = Object.entries(data)
                    .map(([field, errors]) => {
                        const messages = Array.isArray(errors)
                            ? errors.join(", ")
                            : typeof errors === "object"
                                ? JSON.stringify(errors)
                                : errors;

                        return `${field}: ${messages}`;
                    })
                    .join("\n");
            }

            showMessage(errorMessage, "red");
            return;
        }

        showMessage(
            "Registration successful! Redirecting to login...",
            "green"
        );

        // Do not automatically log the user in.
        // Login remains a separate process.
        setTimeout(() => {
            window.location.href = "../index.html";
        }, 1500);

    } catch (error) {
        console.error("Registration error:", error);

        showMessage(
            "Unable to connect to the server. Please check that Django is running.",
            "red"
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Registration";
    }
}

element("finalSubmit").addEventListener(
    "click",
    submitRegistration
);



// ==========================================
// REVIEW BACK BUTTON
// ==========================================

element("reviewBack").addEventListener("click", function() {
    if (registrationData.account.role === "JOB_PROVIDER") {
        goToScreen("companyScreen");
    } else {
        goToScreen("skillsScreen");
    }
});


// ==========================================
// PASSWORD VISIBILITY
// ==========================================

document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", function() {
        const input = element(this.dataset.target);

        input.type = input.type === "password" ? "text" : "password";
        this.textContent = input.type === "password" ? "👁" : "🙈";
    });
});

// ==========================================
// LIVE NAME VALIDATION
// ==========================================

[
    ["firstName", "firstNameError", true],
    ["middleName", "middleNameError", false],
    ["lastName", "lastNameError", true]
].forEach(([fieldId, errorId, required]) => {

    element(fieldId).addEventListener("input", function() {

        const value = this.value.trim();

        if (!value && !required) {
            clearRegistrationNameError(fieldId, errorId);
            return;
        }

        validateRegistrationName(fieldId, errorId);
    });

    element(fieldId).addEventListener("blur", function() {

        const value = this.value.trim();

        if (!value && !required) {
            clearRegistrationNameError(fieldId, errorId);
            return;
        }

        validateRegistrationName(fieldId, errorId);
    });

});
// ==========================================
// INITIAL STATE
// ==========================================

renderEducation();
renderExperience();
renderSkills();
renderCertifications();
