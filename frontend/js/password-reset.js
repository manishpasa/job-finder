
const API_URL = "http://127.0.0.1:8001";

// =========================================
// FORGOT PASSWORD
// =========================================

const forgotPasswordForm = document.getElementById(
    "forgotPasswordForm"
);

if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const button = document.getElementById("sendResetButton");
        const message = document.getElementById("resetMessage");

        message.className = "message";
        message.textContent = "";

        button.disabled = true;
        button.textContent = "Sending...";

        try {
            const response = await fetch(
                `${API_URL}/api/accounts/password-reset/`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ email })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                const errorText = Object.values(data)
                    .flat()
                    .join(" ");

                throw new Error(
                    errorText || "Unable to process your request."
                );
            }

            message.textContent = data.message;
            message.className = "message success";

            forgotPasswordForm.reset();

        } catch (error) {
            message.textContent =
                error.message || "Something went wrong. Please try again.";

            message.className = "message error";

        } finally {
            button.disabled = false;
            button.textContent = "Send Reset Link";
        }
    });
}

// =========================================
// RESET PASSWORD
// =========================================

const resetPasswordForm = document.getElementById(
    "resetPasswordForm"
);

if (resetPasswordForm) {

    const params = new URLSearchParams(window.location.search);

    const uid = params.get("uid");
    const token = params.get("token");

    const message = document.getElementById("resetMessage");
    const button = document.getElementById("resetPasswordButton");

    // Check whether the reset link contains both credentials.
    if (!uid || !token) {
        message.textContent =
            "Invalid password reset link. Please request a new one.";

        message.className = "message error";
        resetPasswordForm.hidden = true;
    }

    resetPasswordForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const password = document.getElementById("newPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        message.className = "message";
        message.textContent = "";

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match.";
            message.className = "message error";
            return;
        }

        button.disabled = true;
        button.textContent = "Resetting...";

        try {
            const response = await fetch(
                `${API_URL}/api/accounts/password-reset/confirm/`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        uid: uid,
                        token: token,
                        password: password,
                        confirm_password: confirmPassword
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                const errorText = Object.values(data)
                    .flat()
                    .join(" ");

                throw new Error(
                    errorText || "Unable to reset your password."
                );
            }

            message.textContent =
                "Your password has been reset successfully. You can now log in.";

            message.className = "message success";

            resetPasswordForm.reset();
            resetPasswordForm.hidden = true;

        } catch (error) {
            message.textContent =
                error.message || "Something went wrong. Please try again.";

            message.className = "message error";

        } finally {
            button.disabled = false;
            button.textContent = "Reset Password";
        }
    });
}
