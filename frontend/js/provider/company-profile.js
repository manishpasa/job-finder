
const API_URL = "http://127.0.0.1:8001";

// =========================================
// 1. AUTHENTICATION
// =========================================

const token = localStorage.getItem("token");
const role = localStorage.getItem("role");
const username = localStorage.getItem("username");

const form = document.getElementById("companyProfileForm");

const editButton = document.getElementById("editCompanyProfile");
const cancelButton = document.getElementById("cancelCompanyEdit");
const saveButton = document.getElementById("saveCompanyProfile");
const saveStatus = document.getElementById("companySaveStatus");

const fields = {
    company_name: document.querySelector('[data-field="company_name"]'),
    company_description: document.querySelector('[data-field="company_description"]'),
    phone: document.querySelector('[data-field="phone"]'),
    website: document.querySelector('[data-field="website"]'),
    address: document.querySelector('[data-field="address"]'),
    social_media_link: document.querySelector('[data-field="social_media_link"]')
};

const displayFields = {
    company_name: document.querySelector('[data-view="company_name"]'),
    company_description: document.querySelector('[data-view="company_description"]'),
    phone: document.querySelector('[data-view="phone"]'),
    website: document.querySelector('[data-view="website"]'),
    address: document.querySelector('[data-view="address"]'),
    social_media_link: document.querySelector('[data-view="social_media_link"]')
};

let originalProfile = {};
let isEditing = false;


// =========================================
// 2. AUTHENTICATION CHECK
// =========================================

if (!token || role !== "JOB_PROVIDER") {
    alert("Please log in using a job provider account.");
    window.location.href = "../../index.html";
}


// =========================================
// 3. TOPBAR
// =========================================

const topUsername = document.getElementById("topUsername");
const userAvatar = document.getElementById("userAvatar");

if (username && topUsername && userAvatar) {
    topUsername.textContent = username;
    userAvatar.textContent = username.charAt(0).toUpperCase();
}


// =========================================
// 4. API HEADERS
// =========================================

function getHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Token ${token}`
    };
}


// =========================================
// 5. LOAD COMPANY PROFILE
// =========================================

async function loadCompanyProfile() {
    saveStatus.textContent = "Loading...";

    try {
        const response = await fetch(
            `${API_URL}/api/accounts/profile/provider/`,
            {
                method: "GET",
                headers: getHeaders()
            }
        );

        if (!response.ok) {
            throw new Error("Unable to load company profile.");
        }

        const data = await response.json();

        originalProfile = normalizeProfile(data);

        populateForm(originalProfile);
        setEditMode(false);

        saveStatus.textContent = "Profile loaded";

    } catch (error) {
        console.error("Company profile loading error:", error);

        saveStatus.textContent = "Loading failed";

        alert(
            "Could not load your company profile. " +
            "Please check that the backend server is running."
        );
    }
}


// =========================================
// 6. NORMALIZE PROFILE DATA
// =========================================

function normalizeProfile(data) {
    return {
        company_name: data.company_name || "",
        company_description: data.company_description || "",
        phone: data.phone || "",
        website: data.website || "",
        address: data.address || "",
        social_media_link: data.social_media_link || ""
    };
}


// =========================================
// 7. POPULATE PROFILE
// =========================================

function populateForm(data) {
    Object.keys(fields).forEach(key => {
        fields[key].value = data[key] || "";
    });

    renderDisplay();
    updateCompletion();
}


// =========================================
// 8. RENDER READABLE PROFILE
// =========================================

function renderDisplay() {
    Object.keys(displayFields).forEach(key => {
        const value = fields[key].value.trim();

        displayFields[key].textContent = value || "Not provided";
    });
}


// =========================================
// 9. VIEW / EDIT MODE
// =========================================

function setEditMode(editing) {
    isEditing = editing;

    Object.keys(fields).forEach(key => {
        fields[key].hidden = !editing;
        displayFields[key].hidden = editing;
    });

    editButton.hidden = editing;
    cancelButton.hidden = !editing;
    saveButton.hidden = !editing;

    saveStatus.textContent = editing
        ? "Editing company profile"
        : "Viewing company profile";
}


// =========================================
// 10. URL VALIDATION
// =========================================

function isValidURL(value) {
    try {
        const url = new URL(value);

        return (
            url.protocol === "http:" ||
            url.protocol === "https:"
        );

    } catch {
        return false;
    }
}


// =========================================
// 11. PROFILE COMPLETION
// =========================================

function updateCompletion() {
    const requiredFields = [
        fields.company_name,
        fields.company_description,
        fields.phone,
        fields.website,
        fields.address,
        fields.social_media_link
    ];

    const completed = requiredFields.filter(
        field => field.value.trim() !== ""
    ).length;

    const percentage = Math.round(
        (completed / requiredFields.length) * 100
    );

    document.getElementById("companyCompletion").textContent =
        `${percentage}%`;

    document.getElementById("companyProgressFill").style.width =
        `${percentage}%`;

    let message = "Complete your company information.";

    if (percentage === 100) {
        message = "Your company profile is complete!";
    } else if (percentage >= 66) {
        message = "Your company profile is looking good.";
    } else if (percentage >= 33) {
        message = "You're making progress. Add more details.";
    }

    document.getElementById("companyCompletionMessage").textContent =
        message;
}


// =========================================
// 12. LIVE FIELD EVENTS
// =========================================

Object.values(fields).forEach(field => {
    field.addEventListener("input", () => {
        updateCompletion();
        saveStatus.textContent = "Unsaved changes";
    });
});


// =========================================
// 13. EDIT PROFILE
// =========================================

function editCompanyProfile() {
    setEditMode(true);
    fields.company_name.focus();
}


// =========================================
// 14. CANCEL EDITING
// =========================================

function cancelCompanyEdit() {
    populateForm(originalProfile);
    setEditMode(false);
    saveStatus.textContent = "Changes discarded";
}


// =========================================
// 15. SAVE COMPANY PROFILE
// =========================================

async function saveCompanyProfile(event) {
    event.preventDefault();

    if (!isEditing) {
        return;
    }

    if (!form.reportValidity()) {
        return;
    }

    const companyName = fields.company_name.value.trim();

    if (!companyName) {
        alert("Company name is required.");
        fields.company_name.focus();
        return;
    }

    // Validate optional URLs.

    for (const key of ["website", "social_media_link"]) {
        const value = fields[key].value.trim();

        if (value && !isValidURL(value)) {
            alert(
                "Please enter a valid URL starting with http:// or https://."
            );

            fields[key].focus();
            return;
        }
    }

    const updatedProfile = {};

    Object.keys(fields).forEach(key => {
        updatedProfile[key] = fields[key].value.trim();
    });

    saveButton.disabled = true;
    cancelButton.disabled = true;

    saveStatus.textContent = "Saving...";

    try {
        const response = await fetch(
            `${API_URL}/api/accounts/profile/provider/`,
            {
                method: "PATCH",
                headers: getHeaders(),
                body: JSON.stringify(updatedProfile)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            const errorMessage =
                data.detail ||
                Object.values(data).flat().join(" ") ||
                "Unable to save company profile.";

            throw new Error(errorMessage);
        }

        originalProfile = normalizeProfile(data);

        populateForm(originalProfile);
        setEditMode(false);

        saveStatus.textContent = "All changes saved";

        alert("Company profile saved successfully.");

    } catch (error) {
        console.error("Company profile saving error:", error);

        saveStatus.textContent = "Save failed";

        alert(error.message || "Something went wrong while saving.");

    } finally {
        saveButton.disabled = false;
        cancelButton.disabled = false;
    }
}


// =========================================
// 16. EVENT LISTENERS
// =========================================

editButton.addEventListener("click", editCompanyProfile);

cancelButton.addEventListener("click", cancelCompanyEdit);

form.addEventListener("submit", saveCompanyProfile);


// =========================================
// 17. INITIALIZE
// =========================================

loadCompanyProfile();
