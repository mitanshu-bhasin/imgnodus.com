import { auth } from './firebase-config.js';
import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

document.addEventListener('DOMContentLoaded', () => {
    const resetForm = document.getElementById('resetForm');
    const emailInput = document.getElementById('emailInput');
    const errorDiv = document.getElementById('authError');
    const successDiv = document.getElementById('authSuccess');
    const resetBtn = document.getElementById('resetBtn');

    function showError(msg) {
        if (errorDiv) {
            errorDiv.textContent = msg;
            errorDiv.style.display = 'block';
            successDiv.style.display = 'none';
        }
    }

    function showSuccess() {
        if (successDiv) {
            successDiv.style.display = 'block';
            errorDiv.style.display = 'none';
            resetForm.style.display = 'none';
        }
    }

    if (resetForm) {
        resetForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = emailInput.value.trim();
            if (!email) {
                showError("Please enter a valid email address.");
                return;
            }

            try {
                resetBtn.disabled = true;
                resetBtn.textContent = 'Sending...';
                
                await sendPasswordResetEmail(auth, email);
                showSuccess();
            } catch (error) {
                console.error("Password reset error:", error);
                if (error.code === 'auth/user-not-found') {
                    showError("No account found with this email address.");
                } else if (error.code === 'auth/invalid-email') {
                    showError("Please enter a valid email address.");
                } else {
                    showError(error.message || "An error occurred. Please try again later.");
                }
            } finally {
                resetBtn.disabled = false;
                resetBtn.textContent = 'Send Reset Link';
            }
        });
    }
});
