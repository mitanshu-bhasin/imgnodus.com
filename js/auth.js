import { auth, db } from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    GoogleAuthProvider, 
    signInWithPopup,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    doc, 
    setDoc, 
    getDoc 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const signupForm = document.getElementById('signupForm');
const loginForm = document.getElementById('loginForm');
const googleSignup = document.getElementById('googleSignup');
const googleLogin = document.getElementById('googleLogin');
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
        // Create new user profile
        await setDoc(userRef, {
            email: user.email,
            uid: user.uid,
            apiKey: 'rzp_live_' + Math.random().toString(36).substring(2, 15),
            storageUsed: 0,
            bandwidthUsed: 0,
            storageLimit: 104857600, // 100MB
            bandwidthLimit: 10737418240, // 10GB
            createdAt: new Date().toISOString()
        });
    }
}

// Redirect if already logged in
onAuthStateChanged(auth, (user) => {
    if (user && (window.location.pathname.includes('login.html') || window.location.pathname.includes('signup.html'))) {
        window.location.href = 'dashboard.html';
    }
});

// Signup Flow
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await initUser(userCredential.user);
            window.location.href = 'dashboard.html';
        } catch (error) {
            showError(error.message);
        }
    });
}

// Login Flow
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        
        try {
            await signInWithEmailAndPassword(auth, email, password);
            window.location.href = 'dashboard.html';
        } catch (error) {
            showError(error.message);
        }
    });
}

// Google Auth
const provider = new GoogleAuthProvider();
const handleGoogle = async () => {
    try {
        const result = await signInWithPopup(auth, provider);
        await initUser(result.user);
        window.location.href = 'dashboard.html';
    } catch (error) {
        showError(error.message);
    }
};

if (googleSignup) googleSignup.addEventListener('click', handleGoogle);
if (googleLogin) googleLogin.addEventListener('click', handleGoogle);
