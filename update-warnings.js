const fs = require('fs');

// 1. Setup Toast Component in CSS
let css = fs.readFileSync('css/index.css', 'utf-8');
if (!css.includes('.toast-container')) {
    css += `
/* ==================== TOAST NOTIFICATIONS ==================== */
.toast-container {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    gap: 10px;
}
.toast {
    min-width: 250px;
    max-width: 350px;
    background: #ffffff;
    border-left: 4px solid var(--primary);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    padding: 12px 16px;
    border-radius: 8px;
    display: flex;
    align-items: flex-start;
    gap: 10px;
    transform: translateX(120%);
    transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.toast.toast-error { border-left-color: #ef4444; }
.toast.toast-success { border-left-color: #22c55e; }
.toast.toast-show { transform: translateX(0); }
.toast-content {
    font-size: 0.85rem;
    color: var(--on-surface);
    font-weight: 500;
}
.toast-close {
    background: transparent;
    border: none;
    color: var(--on-surface-muted);
    cursor: pointer;
    margin-left: auto;
}
`;
    fs.writeFileSync('css/index.css', css);
}

// 2. Add showToast globally and Toast Container to HTML files
const htmlFiles = ['dashboard.html', 'login.html', 'signup.html', 'index.html'];
for (const file of htmlFiles) {
    if (!fs.existsSync(file)) continue;
    let ht = fs.readFileSync(file, 'utf-8');
    if (!ht.includes('toast-container')) {
        ht = ht.replace('</body>', `
    <div class="toast-container" id="toastContainer"></div>
    <script>
        window.showToast = function(msg, type = 'error') {
            const container = document.getElementById('toastContainer');
            if (!container) return;
            const toast = document.createElement('div');
            toast.className = 'toast toast-' + type;
            toast.innerHTML = '<div class="toast-content">' + msg + '</div><button class="toast-close">&times;</button>';
            container.appendChild(toast);
            
            // Trigger animation
            setTimeout(() => toast.classList.add('toast-show'), 10);
            
            const remove = () => {
                toast.classList.remove('toast-show');
                setTimeout(() => toast.remove(), 300);
            };
            
            toast.querySelector('.toast-close').onclick = remove;
            setTimeout(remove, 5000);
        };
    </script>
</body>`);
        fs.writeFileSync(file, ht);
    }
}

// 3. Replace alert() with window.showToast() in JS files
const jsFiles = ['js/dashboard.js', 'js/auth.js', 'js/uploader.js'];
for (const f of jsFiles) {
    if (!fs.existsSync(f)) continue;
    let js = fs.readFileSync(f, 'utf-8');
    js = js.replace(/alert\(/g, 'window.showToast(');
    
    // Auth specific logic additions:
    if (f === 'js/dashboard.js') {
        // Add Resend verification logic 
        // Need to import sendEmailVerification from auth
        if (!js.includes('sendEmailVerification')) {
            js = js.replace('onAuthStateChanged, signOut } from "', 'onAuthStateChanged, signOut, sendEmailVerification } from "');
        }

        // Add resend button inside verification badge
        let oldBadgeHTML = `badge.innerHTML = '<span style="color: #ef4444"><i data-lucide="alert-circle" size="12"></i> Unverified Email</span>';`;
        let newBadgeHTML = `badge.innerHTML = '<span style="color: #ef4444; display:inline-flex; align-items:center; gap:4px;"><i data-lucide="alert-circle" size="12"></i> Unverified Email</span> <button id="resendVerifBtn" style="margin-left: 10px; font-size: 10px; padding: 3px 8px; border-radius: 4px; border: 1px solid #ef4444; background: white; color: #ef4444; cursor: pointer; transition: 0.2s;">Resend Link</button>';
                
                setTimeout(() => {
                    const rBtn = document.getElementById('resendVerifBtn');
                    if (rBtn) {
                        rBtn.onclick = async () => {
                            rBtn.innerText = "Sending...";
                            rBtn.disabled = true;
                            try {
                                await sendEmailVerification(auth.currentUser);
                                window.showToast("Verification link sent! Check your inbox.", "success");
                                rBtn.innerText = "Sent";
                            } catch (e) {
                                window.showToast("Error: " + e.message, "error");
                                rBtn.innerText = "Resend Link";
                                rBtn.disabled = false;
                            }
                        };
                    }
                }, 100);`;
        if (js.includes(oldBadgeHTML)) {
            js = js.replace(oldBadgeHTML, newBadgeHTML);
        }
    }
    
    fs.writeFileSync(f, js);
}

console.log("Warnings and UI verification logic setup completed!");
