const API_URL = "http://127.0.0.1:8001";

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

let editing = false;
let saving = false;

let originalProfile = {};
let profileData = {};

let records = {
    education: [],
    experience: [],
    skills: [],
    certifications: []
};

let skillCatalogue = [];
let recordModalType = null;
let editingRecordId = null;
let allDistricts = [];
const profileFields = [
    "first_name",
    "middle_name",
    "last_name",
    "date_of_birth",
    "gender",
    "marital_status",
    "phone",
    "district",
    "municipality",
    "city_tole",
    "address",
    "headline",
    "career_objective",
    "total_experience_years",
    "is_fresher"
];

const recordConfig = {
    education: {
        endpoint: "/api/cv/education/",
        container: "educationRecords",
        title: "Education",
        fields: [
            { name: "degree", label: "Degree", required: true },
            { name: "institution", label: "Institution", required: true },
            { name: "field_of_study", label: "Field of Study" },
            { name: "start_year", label: "Start Year", type: "number", required: true },
            { name: "end_year", label: "End Year", type: "number" },
            { name: "grade", label: "Grade" },
            { name: "description", label: "Description", type: "textarea", full: true }
        ]
    },

    experience: {
        endpoint: "/api/cv/experience/",
        container: "experienceRecords",
        title: "Work Experience",
        fields: [
            { name: "job_title", label: "Job Title", required: true },
            { name: "company", label: "Company", required: true },
            {
                name: "employment_type",
                label: "Employment Type",
                type: "select",
                options: ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP"]
            },
            { name: "location", label: "Location" },
            { name: "start_date", label: "Start Date", type: "date", required: true },
            { name: "end_date", label: "End Date", type: "date" },
            { name: "is_current", label: "I currently work here", type: "checkbox", full: true },
            { name: "description", label: "Description", type: "textarea", full: true }
        ]
    },

    certifications: {
    endpoint: "/api/cv/certifications/",
    container: "certificationRecords",
    title: "Certification",
    fields: [
        {
            name: "name",
            label: "Certification Name",
            required: true
        },
        {
            name: "issuing_organization",
            label: "Issuing Organization",
            required: true
        }
    ]
}
};

document.addEventListener("DOMContentLoaded", initializeProfile);


// =========================================
// INITIALIZATION
// =========================================

async function initializeProfile() {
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

    document.getElementById("editProfileButton")
        .addEventListener("click", enterEditMode);

    document.getElementById("cancelEditButton")
        .addEventListener("click", cancelEditMode);

    document.getElementById("saveProfileButton")
        .addEventListener("click", saveProfile);

    document.getElementById("recordForm")
        .addEventListener("submit", saveRecord);

    document.getElementById("closeRecordModal")
        .addEventListener("click", closeRecordModal);

    document.getElementById("cancelRecordButton")
        .addEventListener("click", closeRecordModal);

    document.querySelectorAll("[data-add]").forEach(button => {
        button.addEventListener("click", () => {
            openRecordModal(button.dataset.add);
        });
    });

    document.getElementById("isFresher")?.addEventListener(
        "change",
        handleFresherChange
    );

    document.getElementById("skillSearch")?.addEventListener(
        "input",
        renderSkillResults
    );

    document.getElementById("skillCategory")?.addEventListener(
        "change",
        renderSkillResults
    );
await initializeLocationDropdowns();
await loadProfile();
}


// =========================================
// API HELPER
// =========================================

async function fetchAPI(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            Authorization: `Token ${token}`,
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        const message = data.detail ||
            Object.entries(data).map(([key, value]) => {
                const error = Array.isArray(value)
                    ? value.join(", ")
                    : typeof value === "object"
                        ? JSON.stringify(value)
                        : value;

                return `${key}: ${error}`;
            }).join("\n") ||
            `Request failed (${response.status}).`;

        throw new Error(message);
    }

    return data;
}

function getArray(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.results)) return data.results;
    return [];
}
// =========================================
// NEPAL DISTRICT & MUNICIPALITY DROPDOWNS
// =========================================

async function initializeLocationDropdowns() {
    const districtSelect = document.getElementById("district");
    const municipalitySelect = document.getElementById("municipality");

    if (!districtSelect || !municipalitySelect) return;

    try {
        const response = await fetch(
            "../../data/nepal-municipalities.json"
        );

        if (!response.ok) {
            throw new Error("Could not load Nepal location data.");
        }

        const provinceData = await response.json();

        allDistricts = [];

        Object.values(provinceData).forEach(province => {
            province.districts.forEach(district => {
                allDistricts.push(district);
            });
        });

        allDistricts.sort((a, b) =>
            a.district_name_english.localeCompare(
                b.district_name_english
            )
        );

        districtSelect.innerHTML =
            '<option value="">Select District</option>';

        allDistricts.forEach(district => {
            const option = document.createElement("option");

            option.value = district.district_name_english;
            option.textContent = district.district_name_english;

            districtSelect.appendChild(option);
        });

        municipalitySelect.innerHTML =
            '<option value="">Select Municipality</option>';

        municipalitySelect.disabled = true;

        districtSelect.addEventListener("change", function () {
            updateMunicipalityOptions(this.value);
        });

        console.log(
            `Loaded ${allDistricts.length} districts successfully.`
        );

    } catch (error) {
        console.error("Location dropdown error:", error);
        showMessage(
            "Unable to load district and municipality data. Please refresh.",
            "error"
        );
    }
}


// =========================================
// UPDATE MUNICIPALITIES
// =========================================

function updateMunicipalityOptions(
    selectedDistrict,
    selectedMunicipality = ""
) {
    const municipalitySelect =
        document.getElementById("municipality");

    if (!municipalitySelect) return;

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

    municipalitySelect.value = selectedMunicipality;
}

// =========================================
// LOAD PROFILE
// =========================================

async function loadProfile() {
    showMessage("Loading your profile...", "");

    try {
        const [
            account,
            profile,
            education,
            experience,
            skills,
            certifications,
            catalogue
        ] = await Promise.all([
            fetchAPI("/api/accounts/me/"),
            fetchAPI("/api/accounts/profile/seeker/"),
            fetchAPI("/api/cv/education/"),
            fetchAPI("/api/cv/experience/"),
            fetchAPI("/api/cv/skills/"),
            fetchAPI("/api/cv/certifications/"),
            fetchAPI("/api/cv/skill-catalogue/")
        ]);

        document.getElementById("accountUsername").textContent =
            account.username || "—";

        document.getElementById("accountEmail").textContent =
            account.email || "—";

        profileData = normalizeProfile(profile);
        // Restore the saved district and its municipality options
const districtSelect = document.getElementById("district");

if (districtSelect) {
    districtSelect.value = profileData.district || "";

    updateMunicipalityOptions(
        profileData.district || "",
        profileData.municipality || ""
    );
}
        skillCatalogue = getArray(catalogue);

        records = {
            education: getArray(education),
            experience: getArray(experience),
            skills: getArray(skills),
            certifications: getArray(certifications)
        };

        // Link older unlinked skills to catalogue entries by name.
        records.skills.forEach(skill => {
            if (!skill.catalogue_skill) {
                const match = skillCatalogue.find(item =>
                    item.name.trim().toLowerCase() ===
                    skill.name.trim().toLowerCase()
                );

                if (match) {
                    skill.catalogue_skill = match.id;
                }
            }
        });

        renderSkillCategories();

        originalProfile = cloneState();

        renderProfile();
        setEditMode(false);

        showMessage("", "");

    } catch (error) {
        console.error("Profile loading failed:", error);
        showMessage(error.message, "error");
    }
}

function normalizeProfile(profile) {
    const data = {};

    profileFields.forEach(field => {
        data[field] = profile[field] ?? (
            field === "is_fresher" ? false :
            field === "total_experience_years" ? 0 : ""
        );
    });

    return data;
}

function cloneState() {
    return JSON.parse(JSON.stringify({
        profile: profileData,
        records
    }));
}


// =========================================
// RENDER PROFILE
// =========================================

function renderProfile() {
    profileFields.forEach(field => {
        const display = document.querySelector(`[data-display="${field}"]`);
        const input = document.querySelector(`[data-field="${field}"]`);

        if (!display || !input) return;

        const value = profileData[field];

        if (field === "is_fresher") {
            display.textContent = value ? "Fresher" : "Experienced";
            input.checked = Boolean(value);
        } else if (field === "total_experience_years") {
            display.textContent = `${value || 0} years`;
            input.value = value ?? 0;
        } else {
            display.textContent = value || "Not provided";
            input.value = value || "";
        }
    });

    const fullName = [
        profileData.first_name,
        profileData.middle_name,
        profileData.last_name
    ].filter(Boolean).join(" ");

    const location = [
        profileData.city_tole,
        profileData.municipality,
        profileData.district
    ].filter(Boolean).join(", ");

    const displayName = fullName || username;

    document.getElementById("profileDisplayName").textContent = displayName;
    document.getElementById("profileHeadline").textContent =
        profileData.headline || "Professional headline not added";
    document.getElementById("profileLocation").textContent =
        location || "Location not added";
    document.getElementById("profileAvatar").textContent =
        displayName.charAt(0).toUpperCase();

    renderEducation();
    renderExperience();
    renderSkills();
    renderCertifications();
}


// =========================================
// EDIT MODE
// =========================================

function enterEditMode() {
    if (saving) return;

    originalProfile = cloneState();
    setEditMode(true);

    showMessage("You are now editing your profile.", "");
}

function setEditMode(enabled) {
    editing = enabled;

    document.querySelectorAll("[data-display]").forEach(element => {
        element.hidden = enabled;
    });

    document.querySelectorAll("[data-field]").forEach(element => {
        element.hidden = !enabled;
    });

    document.querySelectorAll("[data-add]").forEach(button => {
        button.hidden = !enabled;
    });

    document.getElementById("editProfileButton").hidden = enabled;
    document.getElementById("cancelEditButton").hidden = !enabled;
    document.getElementById("saveProfileButton").hidden = !enabled;

    const skillEditor = document.getElementById("profileSkillEditor");
    const skillsDisplay = document.getElementById("skillsRecords");

    if (skillEditor) skillEditor.hidden = !enabled;
    if (skillsDisplay) skillsDisplay.hidden = enabled;

    renderEducation();
    renderExperience();
    renderSkills();
    renderCertifications();
}


// =========================================
// PROFILE FORM DATA
// =========================================

function getProfileFormData() {
    const data = {};

    profileFields.forEach(field => {
        const input = document.querySelector(`[data-field="${field}"]`);

        if (field === "is_fresher") {
            data[field] = input.checked;
        } else if (field === "total_experience_years") {
            data[field] = input.value === "" ? 0 : Number(input.value);
        } else {
            data[field] = input.value.trim();
        }
    });

    return data;
}


// =========================================
// SAVE PROFILE AND ALL RECORDS
// =========================================

async function saveProfile() {
    if (!editing || saving) return;

    const data = getProfileFormData();

    if (!data.first_name || !data.last_name) {
        showMessage("First name and last name are required.", "error");
        return;
    }

    if (
        !Number.isFinite(data.total_experience_years) ||
        data.total_experience_years < 0 ||
        data.total_experience_years > 999.9
    ) {
        showMessage("Enter a valid experience value.", "error");
        return;
    }

    if (data.is_fresher) {
        data.total_experience_years = 0;
    }

    const button = document.getElementById("saveProfileButton");

    saving = true;
    button.disabled = true;
    button.textContent = "Saving...";

    showMessage("Saving your profile and records...", "");

    try {
        const updated = await fetchAPI(
            "/api/accounts/profile/seeker/",
            {
                method: "PATCH",
                body: JSON.stringify(data)
            }
        );

        profileData = normalizeProfile(updated);
        originalProfile.profile = JSON.parse(JSON.stringify(profileData));

        await syncRecords("education");
        await syncRecords("experience");
        await syncRecords("skills");
        await syncRecords("certifications");

        originalProfile = cloneState();

        renderProfile();
        setEditMode(false);

        showMessage("Your profile has been saved successfully.", "success");

    } catch (error) {
        console.error("Profile save failed:", error);

        showMessage(
            `Some changes may already have been saved. Please review and try again. ${error.message}`,
            "error"
        );

    } finally {
        saving = false;
        button.disabled = false;
        button.textContent = "Save Changes";
    }
}


// =========================================
// SAVE RECORD CHANGES TO BACKEND
// =========================================

async function syncRecords(type) {
    const config = type === "skills"
        ? { endpoint: "/api/cv/skills/" }
        : recordConfig[type];

    const currentRecords = records[type];
    const originalRecords = originalProfile.records[type];

    // Create new records.
    for (let i = 0; i < currentRecords.length; i++) {
        const record = currentRecords[i];

        if (typeof record.id === "string" && record.id.startsWith("temp-")) {
            const payload = getRecordPayload(type, record);

            const result = await fetchAPI(config.endpoint, {
                method: "POST",
                body: JSON.stringify(payload)
            });

            currentRecords[i] = result;
            originalRecords.push(JSON.parse(JSON.stringify(result)));
        }
    }

    // Update existing records.
    for (let i = 0; i < currentRecords.length; i++) {
        const record = currentRecords[i];

        if (typeof record.id === "string" && record.id.startsWith("temp-")) {
            continue;
        }

        const original = originalRecords.find(item =>
            String(item.id) === String(record.id)
        );

        if (!original) continue;

        const payload = getRecordPayload(type, record);
        const originalPayload = getRecordPayload(type, original);

        if (JSON.stringify(payload) !== JSON.stringify(originalPayload)) {
            const result = await fetchAPI(
                `${config.endpoint}${record.id}/`,
                {
                    method: "PATCH",
                    body: JSON.stringify(payload)
                }
            );

            currentRecords[i] = result;

            const originalIndex = originalRecords.findIndex(item =>
                String(item.id) === String(record.id)
            );

            if (originalIndex !== -1) {
                originalRecords[originalIndex] =
                    JSON.parse(JSON.stringify(result));
            }
        }
    }

    // Delete records removed by the user.
    const currentIds = currentRecords.map(record => String(record.id));

    const deletedRecords = originalRecords.filter(record =>
        !currentIds.includes(String(record.id))
    );

    for (const record of deletedRecords) {
        await fetchAPI(`${config.endpoint}${record.id}/`, {
            method: "DELETE"
        });

        const index = originalRecords.findIndex(item =>
            String(item.id) === String(record.id)
        );

        if (index !== -1) {
            originalRecords.splice(index, 1);
        }
    }
}

function getRecordPayload(type, record) {
    if (type === "skills") {
        return {
            name: record.name,
            proficiency: "",
            catalogue_skill: record.catalogue_skill || null
        };
    }

    const config = recordConfig[type];
    const data = {};

    config.fields.forEach(field => {
        let value = record[field.name];

        if (field.type === "checkbox") {
            data[field.name] = Boolean(value);
        } else if (field.type === "number") {
            data[field.name] = value === "" || value === null
                ? null
                : Number(value);
        } else if (field.type === "date") {
            data[field.name] = value || null;
        } else {
            data[field.name] = value ?? "";
        }
    });

    if (type === "experience" && data.is_current) {
        data.end_date = null;
    }

    return data;
}


// =========================================
// CANCEL EDITING
// =========================================

function cancelEditMode() {
    if (saving) return;

    const hasChanges =
        JSON.stringify(cloneState()) !== JSON.stringify(originalProfile);

    if (hasChanges && !confirm("Discard all unsaved changes?")) {
        return;
    }

    profileData = JSON.parse(JSON.stringify(originalProfile.profile));
    records = JSON.parse(JSON.stringify(originalProfile.records));

    closeRecordModal();

    renderProfile();
    setEditMode(false);

    showMessage("Unsaved changes discarded.", "success");
}


// =========================================
// EDUCATION
// =========================================

function renderEducation() {
    const container = document.getElementById("educationRecords");
    container.innerHTML = "";

    if (!records.education.length) {
        container.innerHTML = emptyState("No education records added yet.");
        return;
    }

    records.education.forEach(record => {
        const element = createRecordElement();

        element.innerHTML = `
            <div class="profile-record-main">
                <div class="profile-record-info">
                    <h3></h3>
                    <p></p>
                    <small></small>
                    <p class="profile-record-description"></p>
                </div>
            </div>
        `;

        element.querySelector("h3").textContent =
            record.degree || "Education";

        element.querySelector("p").textContent =
            [record.institution, record.field_of_study]
                .filter(Boolean).join(" · ");

        element.querySelector("small").textContent =
            [
                [record.start_year, record.end_year].filter(Boolean).join(" – "),
                record.grade
            ].filter(Boolean).join(" · ");

        element.querySelector(".profile-record-description").textContent =
            record.description || "";

        const main = element.querySelector(".profile-record-main");
        const actions = recordActions("education", record.id);

        if (actions) main.appendChild(actions);

        container.appendChild(element);
    });
}


// =========================================
// EXPERIENCE
// =========================================

function renderExperience() {
    const container = document.getElementById("experienceRecords");
    container.innerHTML = "";

    if (!records.experience.length) {
        container.innerHTML = emptyState("No work experience added yet.");
        return;
    }

    records.experience.forEach(record => {
        const element = createRecordElement();

        element.innerHTML = `
            <div class="profile-record-main">
                <div class="profile-record-info">
                    <h3></h3>
                    <p></p>
                    <small></small>
                    <p class="profile-record-description"></p>
                </div>
            </div>
        `;

        const dates = [
            record.start_date,
            record.is_current ? "Present" : record.end_date
        ].filter(Boolean).join(" – ");

        element.querySelector("h3").textContent =
            record.job_title || "Work Experience";

        element.querySelector("p").textContent =
            [record.company, record.location].filter(Boolean).join(" · ");

        element.querySelector("small").textContent =
            [record.employment_type, dates].filter(Boolean).join(" · ");

        element.querySelector(".profile-record-description").textContent =
            record.description || "";

        const main = element.querySelector(".profile-record-main");
        const actions = recordActions("experience", record.id);

        if (actions) main.appendChild(actions);

        container.appendChild(element);
    });
}


// =========================================
// SKILLS
// =========================================

function renderSkillCategories() {
    const select = document.getElementById("skillCategory");
    if (!select) return;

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

function renderSkillResults() {
    const container = document.getElementById("skillResults");
    if (!container) return;

    const search = (
        document.getElementById("skillSearch")?.value || ""
    ).trim().toLowerCase();

    const category =
        document.getElementById("skillCategory")?.value || "";

    const selectedIds = records.skills.map(skill =>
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

function addSkill(skill) {
    if (!editing || saving) return;

    const alreadySelected = records.skills.some(item =>
        String(item.catalogue_skill) === String(skill.id)
    );

    if (alreadySelected) return;

    records.skills.push({
        id: `temp-${skill.id}`,
        name: skill.name,
        proficiency: "",
        catalogue_skill: skill.id
    });

    renderSkills();
}

function removeSkill(id) {
    if (!editing || saving) return;

    records.skills = records.skills.filter(record =>
        String(record.id) !== String(id)
    );

    renderSkills();
}

function renderSkills() {
    const container = document.getElementById("skillsRecords");
    const selectedContainer = document.getElementById("selectedSkills");
    const count = document.getElementById("selectedSkillCount");

    if (!container) return;

    container.innerHTML = "";

    if (editing && selectedContainer) {
        selectedContainer.innerHTML = "";

        if (count) {
            count.textContent = `${records.skills.length} selected`;
        }

        if (!records.skills.length) {
            selectedContainer.innerHTML = `
                <span class="skill-empty">No skills selected yet.</span>
            `;
        } else {
            records.skills.forEach(record => {
                const chip = document.createElement("span");
                chip.className = "skill-chip";

                const name = document.createElement("span");
                name.textContent = record.name;

                const remove = document.createElement("button");
                remove.type = "button";
                remove.className = "skill-chip-remove";
                remove.textContent = "×";
                remove.setAttribute("aria-label", `Remove ${record.name}`);

                remove.addEventListener("click", () => {
                    removeSkill(record.id);
                });

                chip.append(name, remove);
                selectedContainer.appendChild(chip);
            });
        }

        renderSkillResults();
        return;
    }

    if (!records.skills.length) {
        container.innerHTML = emptyState("No skills added yet.");
        return;
    }

    const list = document.createElement("div");
    list.className = "profile-skill-list";

    records.skills.forEach(record => {
        const item = document.createElement("div");
        item.className = "profile-skill-item";

        const name = document.createElement("span");
        name.textContent = record.name;

        item.appendChild(name);
        list.appendChild(item);
    });

    container.appendChild(list);
}


// =========================================
// CERTIFICATIONS
// =========================================
function renderCertifications() {
    const container = document.getElementById("certificationRecords");
    container.innerHTML = "";

    if (!records.certifications.length) {
        container.innerHTML = emptyState("No certifications added yet.");
        return;
    }

    records.certifications.forEach(record => {
        const element = createRecordElement();

        element.innerHTML = `
            <div class="profile-record-main">
                <div class="profile-record-info">
                    <h3></h3>
                    <p></p>
                </div>
            </div>
        `;

        element.querySelector("h3").textContent =
            record.name || "Certification";

        element.querySelector("p").textContent =
            record.issuing_organization || "";

        const main = element.querySelector(".profile-record-main");
        const actions = recordActions("certifications", record.id);

        if (actions) main.appendChild(actions);

        container.appendChild(element);
    });
}


// =========================================
// RECORD ELEMENT HELPERS
// =========================================

function createRecordElement() {
    const element = document.createElement("div");
    element.className = "profile-record";
    return element;
}

function emptyState(message) {
    const element = document.createElement("div");
    element.className = "profile-empty-state";
    element.textContent = message;
    return element.outerHTML;
}

function recordActions(type, id) {
    if (!editing) return null;

    const wrapper = document.createElement("div");
    wrapper.className = "profile-record-actions";

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "record-action-button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => openRecordModal(type, id));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "record-action-button delete";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteRecord(type, id));

    wrapper.append(edit, remove);

    return wrapper;
}


// =========================================
// OPEN RECORD MODAL
// =========================================

function openRecordModal(type, id = null) {
    if (!editing || saving || !recordConfig[type]) return;

    recordModalType = type;
    editingRecordId = id;

    const config = recordConfig[type];

    const existing = id
        ? records[type].find(record =>
            String(record.id) === String(id)
        )
        : {};

    if (id && !existing) return;

    document.getElementById("recordModalTitle").textContent =
        `${id ? "Edit" : "Add"} ${config.title}`;

    const fieldsContainer = document.getElementById("recordFormFields");
    fieldsContainer.innerHTML = "";

    config.fields.forEach(field => {
        const wrapper = document.createElement("div");
        wrapper.className = "record-form-field";

        if (field.full) wrapper.classList.add("full-width");

        const label = document.createElement("label");
        label.textContent = field.label;
        label.htmlFor = `record_${field.name}`;

        let input;

        if (field.type === "textarea") {
            input = document.createElement("textarea");
        } else if (field.type === "select") {
            input = document.createElement("select");

            const blank = document.createElement("option");
            blank.value = "";
            blank.textContent = "Select employment type";
            input.appendChild(blank);

            field.options.forEach(option => {
                const item = document.createElement("option");
                item.value = option;
                item.textContent = option.replaceAll("_", " ");
                input.appendChild(item);
            });
        } else {
            input = document.createElement("input");
            input.type = field.type === "checkbox"
                ? "checkbox"
                : field.type || "text";
        }

        input.id = `record_${field.name}`;
        input.name = field.name;

        if (field.required) input.required = true;

        if (field.type === "checkbox") {
            input.checked = Boolean(existing[field.name]);

            const checkboxWrapper = document.createElement("label");
            checkboxWrapper.className = "record-form-checkbox";
            checkboxWrapper.append(input, document.createTextNode(field.label));
            wrapper.appendChild(checkboxWrapper);
        } else {
            input.value = existing[field.name] ?? "";
            wrapper.append(label, input);
        }

        fieldsContainer.appendChild(wrapper);
    });

    if (type === "experience") {
        const currentCheckbox = document.getElementById("record_is_current");
        const endDate = document.getElementById("record_end_date");

        if (currentCheckbox && endDate) {
            const updateEndDate = () => {
                endDate.disabled = currentCheckbox.checked;

                if (currentCheckbox.checked) {
                    endDate.value = "";
                }
            };

            currentCheckbox.addEventListener("change", updateEndDate);
            updateEndDate();
        }
    }

    document.getElementById("recordModal").hidden = false;
}


// =========================================
// STAGE RECORD CHANGES LOCALLY
// =========================================

function saveRecord(event) {
    event.preventDefault();

    if (!editing || saving || !recordModalType) return;

    const config = recordConfig[recordModalType];
    const form = document.getElementById("recordForm");
    const formData = new FormData(form);

    const data = {};

    config.fields.forEach(field => {
        const input = form.elements[field.name];

        if (field.type === "checkbox") {
            data[field.name] = input.checked;
        } else {
            const value = formData.get(field.name)?.trim() ?? "";

            if (field.type === "number") {
                data[field.name] = value === "" ? null : Number(value);
            } else if (field.type === "date") {
                data[field.name] = value || null;
            } else {
                data[field.name] = value;
            }
        }
    });

    if (recordModalType === "experience" && data.is_current) {
        data.end_date = null;
    }

    if (editingRecordId) {
        records[recordModalType] = records[recordModalType].map(record =>
            String(record.id) === String(editingRecordId)
                ? { ...record, ...data }
                : record
        );
    } else {
        records[recordModalType].push({
            id: `temp-${Date.now()}-${Math.random()}`,
            ...data
        });
    }

    renderRecords(recordModalType);
    closeRecordModal();

    showMessage(
        "Record added to your changes. Click Save Changes to apply it.",
        "success"
    );
}

function renderRecords(type) {
    if (type === "education") renderEducation();
    if (type === "experience") renderExperience();
    if (type === "certifications") renderCertifications();
}


// =========================================
// DELETE RECORD LOCALLY
// =========================================

function deleteRecord(type, id) {
    if (!editing || saving) return;

    if (!confirm("Are you sure you want to delete this record?")) {
        return;
    }

    records[type] = records[type].filter(record =>
        String(record.id) !== String(id)
    );

    renderRecords(type);

    showMessage(
        "Record removed from your changes. Click Save Changes to apply it.",
        "success"
    );
}


// =========================================
// CLOSE MODAL
// =========================================

function closeRecordModal() {
    const modal = document.getElementById("recordModal");
    const form = document.getElementById("recordForm");

    if (modal) modal.hidden = true;
    if (form) form.reset();

    recordModalType = null;
    editingRecordId = null;
}


// =========================================
// FRESHER HANDLING
// =========================================

function handleFresherChange() {
    const fresher = document.querySelector('[data-field="is_fresher"]');
    const experience = document.querySelector(
        '[data-field="total_experience_years"]'
    );

    if (!fresher || !experience) return;

    if (fresher.checked) {
        experience.value = 0;
        experience.disabled = true;
    } else {
        experience.disabled = false;
    }
}


// =========================================
// MESSAGES
// =========================================

function showMessage(message, type = "") {
    const element = document.getElementById("profileMessage");

    if (!element) return;

    element.textContent = message;
    element.className = `profile-message ${type}`;
}