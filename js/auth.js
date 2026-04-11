import { auth, db } from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    GoogleAuthProvider, 
    GithubAuthProvider,
    signInWithPopup,
    onAuthStateChanged,
    RecaptchaVerifier,
    signInWithPhoneNumber,
    sendEmailVerification
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    doc, 
    setDoc, 
    getDoc 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const errorDiv = document.getElementById('authError');

function showError(msg) {
    if (errorDiv) {
        errorDiv.textContent = msg;
        errorDiv.style.display = 'block';
    }
}

async function initUser(user) {
    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        await setDoc(userRef, {
            email: user.email || '',
            phoneNumber: user.phoneNumber || '',
            uid: user.uid,
            apiKey: 'IR_LIVE_' + Math.random().toString(36).substring(2, 15).toUpperCase(),
            storageUsed: 0,
            bandwidthUsed: 0,
            storageLimit: 104857600, // 100MB
            bandwidthLimit: 10737418240, // 10GB
            createdAt: new Date().toISOString()
        });
    }
}

// Redirect if logged in
onAuthStateChanged(auth, (user) => {
    if (user && (window.location.pathname.includes('login.html') || window.location.pathname.includes('signup.html'))) {
        window.location.href = 'dashboard.html';
    }
});

let currentIdentifier = '';

// Step 1: Identifier
const stepIdentifierForm = document.getElementById('stepIdentifierForm');
if (stepIdentifierForm) {
    stepIdentifierForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const val = document.getElementById('identifierInput').value.trim();
        if (!val) return;

        currentIdentifier = val;
        errorDiv.style.display = 'none';

        if (/^[\+\d\s-]+$/.test(val)) {
            // Phone Flow
            let phone = val.replace(/\s+/g, '');
            if (!phone.startsWith('+')) phone = '+91' + phone; // Default IN

            document.getElementById('stepIdentifierForm').style.display = 'none';
            document.getElementById('stepOTPForm').style.display = 'block';
            document.getElementById('displayPhone').innerText = phone;

            try {
                if (!window.recaptchaVerifier) {
                    window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                        'size': 'normal'
                    });
                }
                const confirmationResult = await signInWithPhoneNumber(auth, phone, window.recaptchaVerifier);
                window.confirmationResult = confirmationResult;
            } catch (err) {
                showError(err.message);
                document.getElementById('stepOTPForm').style.display = 'none';
                document.getElementById('stepIdentifierForm').style.display = 'block';
            }
        } else {
            // Email Flow
            document.getElementById('stepIdentifierForm').style.display = 'none';
            document.getElementById('stepPasswordForm').style.display = 'block';
            document.getElementById('displayEmail').innerText = val;
        }
    });

    document.getElementById('editIdentifierBtn').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('stepPasswordForm').style.display = 'none';
        document.getElementById('stepIdentifierForm').style.display = 'block';
    });

    document.getElementById('editPhoneBtn').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('stepOTPForm').style.display = 'none';
        document.getElementById('stepIdentifierForm').style.display = 'block';
    });

    // Step 2a: Password (Email Flow)
    document.getElementById('stepPasswordForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const pwd = document.getElementById('passwordInput').value;
        const btn = document.getElementById('stepPasswordBtn');
        const isSignupPage = window.location.pathname.includes('signup.html');
        
        btn.disabled = true;
        btn.innerText = 'Please wait...';

        try {
            // Attempt Sign In First
            const cred = await signInWithEmailAndPassword(auth, currentIdentifier, pwd);
            await initUser(cred.user);
            window.location.href = 'dashboard.html';
        } catch (err) {
            // If user doesn't exist AND we are on signup page, block it
            if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
                if (isSignupPage) {
                    showError("Email/Password registration is disabled. Please use Google or GitHub to create an account.");
                    btn.disabled = false;
                    btn.innerText = 'Sign Up';
                } else {
                    // This is login page, but user found or invalid cred. 
                    // We don't want to auto-signup here anymore if the user said "sign up hata de"
                    showError("Account not found or invalid credentials. If you are new, please sign up using Google or GitHub.");
                    btn.disabled = false;
                    btn.innerText = 'Sign In';
                }
            } else {
                showError(err.message);
                btn.disabled = false;
                btn.innerText = 'Continue';
            }
        }
    });

    // Step 2b: OTP (Phone Flow)
    document.getElementById('stepOTPForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = document.getElementById('otpInput').value.trim();
        if (!code) return;

        const btn = document.getElementById('stepOTPBtn');
        btn.disabled = true;
        btn.innerText = 'Verifying...';

        try {
            const result = await window.confirmationResult.confirm(code);
            await initUser(result.user);
            window.location.href = 'dashboard.html';
        } catch (err) {
            showError("Invalid or expired OTP.");
            btn.disabled = false;
            btn.innerText = 'Verify Code';
        }
    });
}

// Google Auth
const googleLogin = document.getElementById('googleLogin');
if (googleLogin) {
    googleLogin.addEventListener('click', async () => {
        const provider = new GoogleAuthProvider();
        try {
            const result = await signInWithPopup(auth, provider);
            await initUser(result.user);
            window.location.href = 'dashboard.html';
        } catch (error) {
            showError(error.message);
        }
    });
}

// GitHub Auth
const githubLogin = document.getElementById('githubLogin');
if (githubLogin) {
    githubLogin.addEventListener('click', async () => {
        const provider = new GithubAuthProvider();
        try {
            const result = await signInWithPopup(auth, provider);
            await initUser(result.user);
            window.location.href = 'dashboard.html';
        } catch (error) {
            if (error.code === 'auth/account-exists-with-different-credential') {
                showError("An account already exists with the same email address but different sign-in credentials. Please use Google to login.");
            } else {
                showError(error.message);
            }
        }
    });
}
