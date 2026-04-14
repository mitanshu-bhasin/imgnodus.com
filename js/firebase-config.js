import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-analytics.js";

const env = window._env_ || window.env || {};

const firebaseConfig = {
  apiKey: env.FIREBASE_API_KEY || "AIzaSyDadazHFf525KrsOoQWUP5yJ7q7uxyf3lw",
  authDomain: env.FIREBASE_AUTH_DOMAIN || "explyras.firebaseapp.com",
  projectId: env.FIREBASE_PROJECT_ID || "explyras",
  storageBucket: env.FIREBASE_STORAGE_BUCKET || "explyras.firebasestorage.app",
  messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID || "411853553644",
  appId: env.FIREBASE_APP_ID || "1:411853553644:web:eca79eab846b6a5149cac9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const analytics = getAnalytics(app);

export { app, auth, db, storage, analytics };
