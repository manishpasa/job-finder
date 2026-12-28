
const API_URL = "http://127.0.0.1:8000";

// =====================================
// 1. CHECK AUTHENTICATION
// =====================================

const token = localStorage.getItem("token");
const username = localStorage.getItem("username");
const role = localStorage.getItem("role");

if (!token || !username) {
    window.location.href = "../../index.html";
}

if (role !== "JOB_SEEKER") {
    if (role === "JOB_PROVIDER") {
        window.location.href = "../provider/dashboard.html";
    } else {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("role");

        window.location.href = "../../index.html";
    }
}

// =====================================
// 2. DISPLAY USER INFORMATION
// =====================================

const welcomeUsername = document.getElementById("welcomeUsername");
const topUsername = document.getElementById("topUsername");
const userAvatar = document.getElementById("userAvatar");

if (username) {
    welcomeUsername.textContent = username;
    topUsername.textContent = username;
    userAvatar.textContent = username.charAt(0).toUpperCase();
}

// =====================================
// 3. MOBILE SIDEBAR
// =====================================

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

// =====================================
// 4. LOGOUT
// =====================================

document.getElementById("logoutButton").addEventListener("click", function () {
    const confirmLogout = confirm("Are you sure you want to log out?");

    if (confirmLogout) {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("role");

        window.location.href = "../../index.html";
    }
});

// =====================================
// 5. INITIALIZATION
// =====================================

console.log("Job Seeker Dashboard initialized.");
console.log("Logged in as:", username);
