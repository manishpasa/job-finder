
const API_URL = "http://127.0.0.1:8000";

// Login form submission
document.getElementById("loginForm").addEventListener("submit", login);


// Login function
async function login(event) {

    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const message = document.getElementById("message");
    const loginButton = document.getElementById("loginButton");

    message.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {

        const response = await fetch(
            `${API_URL}/api/accounts/login/`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    username: username,
                    password: password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.non_field_errors?.[0] ||
                data.detail ||
                "Invalid username or password."
            );
        }

        // Save authentication token
        localStorage.setItem("token", data.token);

        // Save logged-in user information
        localStorage.setItem("username", data.username);
        localStorage.setItem("role", data.role);

        message.style.color = "green";
        message.textContent = "Login successful! Welcome " + data.username;

        console.log("Logged in user:", data);

        // Dashboard redirection will be added
        // after we build the dashboard pages.

    }

    catch (error) {

        message.style.color = "red";
        message.textContent = error.message;

        console.error("Login error:", error);

    }

    finally {

        loginButton.disabled = false;
        loginButton.textContent = "Login";

    }

}


// Show / Hide password
document.getElementById("togglePassword").addEventListener("click", function () {

    const passwordInput = document.getElementById("password");

    if (passwordInput.type === "password") {

        passwordInput.type = "text";
        this.textContent = "🙈";
        this.setAttribute("aria-label", "Hide password");

    } else {

        passwordInput.type = "password";
        this.textContent = "👁";
        this.setAttribute("aria-label", "Show password");

    }

});


// Forgot password placeholder
document.getElementById("forgotPassword").addEventListener("click", function (event) {

    event.preventDefault();
    alert("Password recovery will be available soon.");

});
