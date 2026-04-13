import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-analytics.js";

// For standalone deployment, we use hardcoded config (or process.env if bundled)
const firebaseConfig = {
  apiKey: "AIzaSyDadazHFf525KrsOoQWUP5yJ7q7uxyf3lw",
  authDomain: "explyras.firebaseapp.com",
  projectId: "explyras",
  storageBucket: "explyras.firebasestorage.app",
  messagingSenderId: "411853553644",
  appId: "1:411853553644:web:eca79eab846b6a5149cac9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
// Analytics might fail on some domains, but initialized here
let analytics = null;
try {
    analytics = getAnalytics(app);
} catch(e) { console.warn("Analytics blocked or inactive"); }

export { app, auth, db, storage, analytics };
