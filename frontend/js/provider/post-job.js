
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
    // 3. FORM ELEMENTS
    // =========================================

    const postJobForm = document.getElementById("postJobForm");
    const submitButton = document.getElementById("submitJobButton");
    const formMessage = document.getElementById("formMessage");

    const skillSearch = document.getElementById("skillSearch");
    const skillCategory = document.getElementById("skillCategory");
    const skillResults = document.getElementById("skillResults");
    const selectedSkillsContainer = document.getElementById("selectedSkills");
    const selectedSkillCount = document.getElementById("selectedSkillCount");

    // Available skills from database
    let availableSkills = [];

    // Selected skills, stored by their database ID
    const selectedSkills = new Map();
        // Detect whether this page is editing an existing job
    const editJobId = new URLSearchParams(
        window.location.search
    ).get("edit");

    const isEditMode = Boolean(editJobId);
    let catalogueLoaded = false;


    // =========================================
    // 4. MESSAGE HANDLER
    // =========================================

    function showMessage(message, type) {
        formMessage.textContent = message;
        formMessage.className = "form-message " + type;

        formMessage.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }


    // =========================================
    // 5. API ERROR HANDLER
    // =========================================

    function getErrorMessage(data) {

        if (typeof data === "string") {
            return data;
        }

        if (Array.isArray(data)) {
            return data.map(item => getErrorMessage(item)).join(" ");
        }

        if (data && typeof data === "object") {

            if (data.detail) {
                return getErrorMessage(data.detail);
            }

            return Object.entries(data)
                .map(([field, errors]) => {

                    const fieldName = field
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, letter => letter.toUpperCase());

                    return fieldName + ": " + getErrorMessage(errors);
                })
                .join(" | ");
        }

        return "Something went wrong. Please try again.";
    }


    // =========================================
    // 6. LOAD SKILL CATALOGUE
    // =========================================

    async function loadSkillCatalogue() {

        skillResults.textContent = "Loading available skills...";

        try {

            const response = await fetch(
                `${API_URL}/api/cv/skill-catalogue/`,
                {
                    headers: {
                        "Authorization": `Token ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Skill catalogue error: ${response.status}`);
            }

            const data = await response.json();

            if (!Array.isArray(data)) {
                throw new Error("Invalid skill catalogue response.");
            }

            availableSkills = data;
            catalogueLoaded = true;

            // Build category options from database
            const categories = [
                ...new Set(
                    availableSkills
                        .map(skill => skill.category)
                        .filter(Boolean)
                )
            ].sort();

            categories.forEach(category => {

                const option = document.createElement("option");

                option.value = category;
                option.textContent = category;

                skillCategory.appendChild(option);

            });

            renderSkillResults();

            console.log(
                "Skill catalogue loaded:",
                availableSkills.length,
                "skills"
            );

        } catch (error) {

            console.error("Skill catalogue loading error:", error);

            skillResults.textContent =
                "Unable to load skills. Please refresh the page and try again.";

            showMessage(
                "Unable to load the skill catalogue. Please refresh the page before publishing.",
                "error"
            );
        }
    }
    // =========================================
    // LOAD EXISTING JOB FOR EDITING
    // =========================================

    async function loadJobForEditing() {

        try {

            const response = await fetch(
                `${API_URL}/api/jobs/${editJobId}/`,
                {
                    headers: {
                        "Authorization": `Token ${token}`
                    }
                }
            );

            const job = await response.json();

            if (!response.ok) {
                throw new Error("Unable to load this job.");
            }

            // Populate existing job information
            document.getElementById("title").value = job.title || "";
            document.getElementById("category").value = job.category || "";
            document.getElementById("location").value = job.location || "";
            document.getElementById("employmentType").value =
                job.employment_type || "";

            document.getElementById("description").value =
                job.description || "";

            document.getElementById("minExperience").value =
                job.min_experience_years ?? 0;

            document.getElementById("vacancies").value =
                job.vacancies ?? 1;

            document.getElementById("salary").value =
                job.salary || "";

            document.getElementById("deadline").value =
                job.deadline || "";

            // Restore previously selected skills
            selectedSkills.clear();

            (job.selected_skills || []).forEach(skill => {

                const catalogueSkill = availableSkills.find(
                    item => item.id === skill.id
                );

                if (catalogueSkill) {
                    selectedSkills.set(
                        catalogueSkill.id,
                        catalogueSkill
                    );
                }

            });

            renderSelectedSkills();
            renderSkillResults();

            // Change page heading and button
            document.querySelector(".page-heading h1").textContent =
                "Edit Job Post";

            document.querySelector(".page-heading p").textContent =
                "Update your job listing and requirements.";

            submitButton.textContent = "Save Changes";

            console.log("Job loaded for editing:", job);

        } catch (error) {

            console.error("Edit job loading error:", error);

            showMessage(
                "Unable to load the job details. Please return to My Job Posts.",
                "error"
            );

            submitButton.disabled = true;
        }
    }


    // =========================================
    // 7. DISPLAY SEARCH RESULTS
    // =========================================

    function renderSkillResults() {

        skillResults.replaceChildren();

        if (!catalogueLoaded) {
            skillResults.textContent = "Skills are unavailable.";
            return;
        }

        const searchText = skillSearch.value
            .trim()
            .toLowerCase();

        const selectedCategory = skillCategory.value;

        const filteredSkills = availableSkills.filter(skill => {

            const matchesSearch = skill.name
                .toLowerCase()
                .includes(searchText);

            const matchesCategory =
                !selectedCategory ||
                skill.category === selectedCategory;

            const notSelected = !selectedSkills.has(skill.id);

            return matchesSearch && matchesCategory && notSelected;
        });

        if (filteredSkills.length === 0) {

            const emptyMessage = document.createElement("p");

            emptyMessage.className = "skill-placeholder";

            emptyMessage.textContent = searchText
                ? "No matching skills found."
                : "All matching skills have been selected.";

            skillResults.appendChild(emptyMessage);

            return;
        }

        // Limit visible results for a cleaner interface
        filteredSkills.slice(0, 30).forEach(skill => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "skill-option";

            button.setAttribute("role", "option");

            const skillName = document.createElement("span");
            skillName.textContent = skill.name;

            const category = document.createElement("small");
            category.textContent = skill.category || "Other";

            button.appendChild(skillName);
            button.appendChild(category);

            button.addEventListener("click", () => {
                addSkill(skill);
            });

            skillResults.appendChild(button);

        });
    }


    // =========================================
    // 8. ADD SELECTED SKILL
    // =========================================

    function addSkill(skill) {

        if (selectedSkills.has(skill.id)) {
            return;
        }

        selectedSkills.set(skill.id, skill);

        renderSelectedSkills();
        renderSkillResults();
    }


    // =========================================
    // 9. REMOVE SELECTED SKILL
    // =========================================

    function removeSkill(skillId) {

        selectedSkills.delete(skillId);

        renderSelectedSkills();
        renderSkillResults();
    }


    // =========================================
    // 10. DISPLAY SELECTED SKILL BUBBLES
    // =========================================

    function renderSelectedSkills() {

        selectedSkillsContainer.replaceChildren();

        selectedSkillCount.textContent =
            `${selectedSkills.size} selected`;

        if (selectedSkills.size === 0) {

            const emptyMessage = document.createElement("span");

            emptyMessage.className = "skill-empty";
            emptyMessage.textContent = "No skills selected yet.";

            selectedSkillsContainer.appendChild(emptyMessage);

            return;
        }

        selectedSkills.forEach(skill => {

            const chip = document.createElement("div");

            chip.className = "skill-chip";

            const name = document.createElement("span");

            name.textContent = skill.name;

            const removeButton = document.createElement("button");

            removeButton.type = "button";
            removeButton.textContent = "×";
            removeButton.setAttribute(
                "aria-label",
                `Remove ${skill.name}`
            );

            removeButton.addEventListener("click", () => {
                removeSkill(skill.id);
            });

            chip.appendChild(name);
            chip.appendChild(removeButton);

            selectedSkillsContainer.appendChild(chip);

        });
    }


    // =========================================
    // 11. SEARCH AND CATEGORY EVENTS
    // =========================================

    skillSearch.addEventListener("input", renderSkillResults);

    skillCategory.addEventListener("change", renderSkillResults);


    // =========================================
    // 12. RESET SKILL SELECTION
    // =========================================

    function resetSelectedSkills() {

        selectedSkills.clear();

        skillSearch.value = "";
        skillCategory.value = "";

        renderSelectedSkills();
        renderSkillResults();
    }


    // =========================================
    // 13. SUBMIT JOB
    // =========================================

    postJobForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        formMessage.className = "form-message";
        formMessage.textContent = "";

        if (!postJobForm.reportValidity()) {
            return;
        }

        if (!catalogueLoaded) {

            showMessage(
                "The skill catalogue is not available. Please refresh the page.",
                "error"
            );

            return;
        }

        const title = document.getElementById("title").value.trim();
        const category = document.getElementById("category").value.trim();
        const location = document.getElementById("location").value.trim();
        const description = document.getElementById("description").value.trim();

        const vacancies = Number(document.getElementById("vacancies").value);
        const minExperience = Number(document.getElementById("minExperience").value);

        if (!title || !category || !location || !description) {

            showMessage(
                "Please fill in all required fields.",
                "error"
            );

            return;
        }

        if (!Number.isInteger(vacancies) || vacancies < 1) {

            showMessage(
                "There must be at least one vacancy.",
                "error"
            );

            return;
        }

        if (!Number.isInteger(minExperience) || minExperience < 0) {

            showMessage(
                "Minimum experience cannot be negative.",
                "error"
            );

            return;
        }

        // Convert selected skills into API-compatible data
        const selectedSkillList = [...selectedSkills.values()];

        const jobData = {

            title: title,

            description: description,

            // Backward compatibility
            required_skills: selectedSkillList
                .map(skill => skill.name)
                .join(", "),

            // Structured skill relationships
            skill_ids: selectedSkillList.map(skill => skill.id),

            category: category,

            location: location,

            employment_type:
                document.getElementById("employmentType").value,

            salary:
                document.getElementById("salary").value.trim(),

            deadline:
                document.getElementById("deadline").value || null,

            vacancies: vacancies,

            min_experience_years: minExperience
        };

        submitButton.disabled = true;
        submitButton.textContent = "Publishing...";

        try {

            const response = await fetch(
                isEditMode
                    ? `${API_URL}/api/jobs/${editJobId}/`
                    : `${API_URL}/api/jobs/`,
                {

                method: isEditMode ? "PATCH" : "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Token ${token}`
                },

                body: JSON.stringify(jobData)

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

                if (response.status === 403) {

                    showMessage(
                        "You do not have permission to publish jobs.",
                        "error"
                    );

                    return;
                }

                showMessage(getErrorMessage(data), "error");

                return;
            }

            // Successful publication
            showMessage(
                isEditMode
                    ? "Your job has been updated successfully!"
                    : "Your job has been published successfully!",
                "success"
            );

            postJobForm.reset();

            resetSelectedSkills();

            console.log("Published job:", data);

        } catch (error) {

            console.error("Job publishing error:", error);

            showMessage(
                "Unable to connect to the server. Please check your Django server and try again.",
                "error"
            );

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Publish Job →";

        }

    });


    // =========================================
    // 14. INITIALIZE PAGE
    // =========================================

    renderSelectedSkills();

loadSkillCatalogue().then(() => {

    if (isEditMode) {
        loadJobForEditing();
    }

});

    console.log("Post Job page initialized.");
    console.log("Logged in as:", username);

}
