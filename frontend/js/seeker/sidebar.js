
// =========================================
// SEEKER SHARED SIDEBAR
// =========================================

document.addEventListener("DOMContentLoaded", async function () {

    const sidebarContainer = document.getElementById("seekerSidebar");

    if (!sidebarContainer) {
        console.error("Seeker sidebar container not found.");
        return;
    }

    try {
        const response = await fetch("./sidebar.html");

        if (!response.ok) {
            throw new Error("Unable to load seeker sidebar.");
        }

        sidebarContainer.innerHTML = await response.text();

        initializeSidebar();

    } catch (error) {
        console.error("Sidebar loading failed:", error);
    }

});


// =========================================
// SIDEBAR INITIALIZATION
// =========================================

function initializeSidebar() {

    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menuToggle");
    const logoutButton = document.getElementById("logoutButton");

    // Highlight active page.
    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .replace(".html", "");

    document.querySelectorAll(".nav-link").forEach(link => {

        link.classList.toggle(
            "active",
            link.dataset.page === currentPage
        );

    });

    // Mobile sidebar.
    if (menuToggle && sidebar) {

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

    }

    // Logout.
    if (logoutButton) {

        logoutButton.addEventListener("click", function () {

            const confirmLogout = confirm(
                "Are you sure you want to log out?"
            );

            if (!confirmLogout) return;

            localStorage.removeItem("token");
            localStorage.removeItem("username");
            localStorage.removeItem("role");
            localStorage.removeItem("user_id");

            window.location.href = "../../index.html";

        });

    }

}
