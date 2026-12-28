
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

        const confirmLogout = confirm("Are you sure you want to log out?");

        if (confirmLogout) {
            localStorage.removeItem("token");
            localStorage.removeItem("username");
            localStorage.removeItem("role");

            window.location.href = "../../index.html";
        }
    });


    // =========================================
    // 4. FORM ELEMENTS
    // =========================================

    const postJobForm = document.getElementById("postJobForm");
    const submitButton = document.getElementById("submitJobButton");
    const formMessage = document.getElementById("formMessage");


    // =========================================
    // 5. MESSAGE HANDLER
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
    // 6. API ERROR HANDLER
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
    // 7. SUBMIT JOB
    // =========================================

    postJobForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        formMessage.className = "form-message";
        formMessage.textContent = "";

        // Browser validation
        if (!postJobForm.reportValidity()) {
            return;
        }

        const title = document.getElementById("title").value.trim();
        const category = document.getElementById("category").value.trim();
        const location = document.getElementById("location").value.trim();
        const description = document.getElementById("description").value.trim();

        const vacancies = Number(document.getElementById("vacancies").value);
        const minExperience = Number(document.getElementById("minExperience").value);

        if (!title || !category || !location || !description) {
            showMessage("Please fill in all required fields.", "error");
            return;
        }

        if (!Number.isInteger(vacancies) || vacancies < 1) {
            showMessage("There must be at least one vacancy.", "error");
            return;
        }

        if (!Number.isInteger(minExperience) || minExperience < 0) {
            showMessage("Minimum experience cannot be negative.", "error");
            return;
        }

        // Build API payload
        const jobData = {
            title: title,
            description: description,

            required_skills: document.getElementById("requiredSkills").value.trim(),

            category: category,
            location: location,

            employment_type: document.getElementById("employmentType").value,

            salary: document.getElementById("salary").value.trim(),

            deadline: document.getElementById("deadline").value || null,

            vacancies: vacancies,

            min_experience_years: minExperience
        };

        submitButton.disabled = true;
        submitButton.textContent = "Publishing...";

        try {

            const response = await fetch(`${API_URL}/api/jobs/`, {
                method: "POST",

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
                "Your job has been published successfully!",
                "success"
            );

            postJobForm.reset();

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


    console.log("Post Job page initialized.");
    console.log("Logged in as:", username);

}
