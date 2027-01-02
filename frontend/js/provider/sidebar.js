
document.addEventListener("DOMContentLoaded", async () => {
    const sidebarContainer = document.getElementById("providerSidebar");

    if (!sidebarContainer) {
        console.error("Provider sidebar container not found.");
        return;
    }

    // Resolve the sidebar relative to the current page.
    const currentPath = window.location.pathname;

    const sidebarPath = currentPath.includes("/components/provider/")
        ? "./sidebar.html"
        : "../../components/provider/sidebar.html";

    try {
        const response = await fetch(sidebarPath);

        if (!response.ok) {
            throw new Error(`Sidebar loading failed: ${response.status}`);
        }

        const sidebarHTML = await response.text();
        sidebarContainer.innerHTML = sidebarHTML;

        // Highlight current page.
        const currentPage = currentPath.split("/").pop();

        document.querySelectorAll("#sidebar .nav-link").forEach(link => {
            if (link.dataset.page === currentPage) {
                link.classList.add("active");
            }
        });

        // Mobile sidebar toggle.
        const sidebar = document.getElementById("sidebar");
        const menuToggle = document.getElementById("menuToggle");

        if (sidebar && menuToggle) {
            menuToggle.addEventListener("click", () => {
                sidebar.classList.toggle("active");
            });

            document.addEventListener("click", event => {
                if (
                    window.innerWidth <= 760 &&
                    !sidebar.contains(event.target) &&
                    !menuToggle.contains(event.target)
                ) {
                    sidebar.classList.remove("active");
                }
            });
        }

        // Logout.
        const logoutButton = document.getElementById("logoutButton");
        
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

        
    } catch (error) {
        console.error("Error loading provider sidebar:", error);
    }
});
