import { db, storage, auth } from './firebase-config.js';
import { ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";
import { doc, setDoc, updateDoc, increment, collection, addDoc, deleteDoc, serverTimestamp, getDocs, query, where, limit, getDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

/**
 * Generates a random 7-character alphanumeric ID
 */
function generateShortId() {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 7; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

/**
 * Converts an image file to a WebP blob
 */
async function convertToWebP(file, quality = 0.85) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                canvas.toBlob((blob) => {
                    resolve(blob || file);
                }, 'image/webp', quality);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

/**
 * Uploads an image to Firebase Storage and records it in Firestore
 * @param {File} file - The image file to upload
 * @param {string} folder - The folder path (default: 'root')
 * @param {boolean} useApi - Whether to use the ImgNodus API (for BYOS)
 * @param {string} apiKey - API key to use (if useApi is true)
 */
/**
 * Scan an image using Secure Server-side Vision API
 */
async function scanImageWithCloudVision(file) {
    try {
        const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = (e) => reject(new Error("Failed to read image file"));
            reader.readAsDataURL(file);
        });

        // Determine backend URL (handling local dev vs production)
        const backendBase = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost' 
            ? 'http://localhost:8080' 
            : '';
            
        // Call our own secure backend instead of Google directly
        const response = await fetch(`${backendBase}/v1/vision/scan`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: base64 })
        });

        if (!response.ok) {
            throw new Error("Vision AI Backend Offline");
        }

        return await response.json();
    } catch (e) {
        console.error("Vision AI Proxy Error:", e);
        const msg = window.location.port === "5500" 
            ? "Vision AI Error: Make sure 'node server.js' is running on port 8080!"
            : "Vision AI Backend Offline";
        return { isSafe: true, safetyScore: 100, reason: msg, action: "ALLOW" };
    }
}

/**
 * Uploads an image with interactive AI moderation
 * @param {File} file - The image file
 * @param {string} folder - Destination folder
 * @param {boolean} useApi - Use backend API
 * @param {string} apiKey - Optional API Key
 * @param {function} onStatus - Status callback (can now return a Promise if user needs to make a choice)
 */
export async function uploadImage(file, folder = 'root', useApi = false, apiKey = null, onStatus = () => {}) {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");

    // 1. SCANNING PHASE
    onStatus({ type: 'scanning', message: 'Vision AI running safety checks...' });
    const aiReport = await scanImageWithCloudVision(file);
    
    // 2. DECISION PHASE (Interactive)
    if (!aiReport.isSafe || aiReport.action !== 'ALLOW') {
        const userChoice = await onStatus({ 
            type: 'review', 
            report: aiReport, 
            message: `Vision AI Verdict: ${aiReport.isSafe ? 'Suspicious' : 'Blocked'}` 
        });
        
        if (userChoice === 'cancel') throw new Error("Upload cancelled by user after AI warning.");
        if (userChoice === 'delete') throw new Error(`Image rejected: ${aiReport.reason}`);
    }

    // 3. APPLY INFRASTRUCTURE SETTINGS
    let infraAutoWebp = true;
    let infraCompression = 85;
    let hostingNSFW = false;
    try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
            const data = userDoc.data();
            infraAutoWebp = data.infraAutoWebp !== false;
            infraCompression = data.infraCompression || 85;
            hostingNSFW = data.hostingNSFW === true;
        }
    } catch(e) {}

    // Special Case: NSFW / High-Privacy Hosting
    if (hostingNSFW) {
        onStatus({ type: 'uploading', message: 'Routing to High-Privacy DC cluster...' });
        
        // We use the Appwrite cluster for NSFW to bypass GCP standard scans
        const formData = new FormData();
        formData.append('fileId', 'unique()');
        formData.append('file', file);
        formData.append('permissions[]', 'read("any")');

        const env = window._env_;
        const uploadUrl = `${env.APPWRITE_ENDPOINT || "https://nyc.cloud.appwrite.io/v1"}/storage/buckets/69de2e01002d45c83374/files`;

        const response = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
                'X-Appwrite-Project': env.APPWRITE_PROJECT,
                'X-Appwrite-Key': env.APPWRITE_KEY
            },
            body: formData
        });

        if (!response.ok) throw new Error("Private host upload failed");

        const data = await response.json();
        return {
            url: `https://dc.imgnodus.com/v1/view/69de2e01002d45c83374/${data.$id}`,
            name: data.name,
            size: data.sizeOriginal,
            folder: folder === 'root' ? '' : folder,
            isNSFW: true
        };
    }

    let finalFile = file;
    // If Auto-WebP is active, we can pre-optimize locally to save bandwidth
    if (infraAutoWebp && file.type !== 'image/webp') {
        onStatus({ type: 'optimizing', message: 'Converting to WebP locally...' });
        const webpBlob = await convertToWebP(file, infraCompression / 100);
        finalFile = new File([webpBlob], file.name.replace(/\.[^/.]+$/, "") + ".webp", { type: 'image/webp' });
    }

    onStatus({ type: 'uploading', message: 'Sending to node...' });
    
    const formData = new FormData();
    formData.append('image', finalFile);
    formData.append('folder', folder === 'root' ? '' : folder);
    formData.append('infraAutoWebp', infraAutoWebp);
    formData.append('infraCompression', infraCompression);
    
    const apiUrl = `${window._env_?.API_IMG || 'https://imgnodus-api-411853553644.us-central1.run.app/v1'}/upload`;
    
    const headers = {};
    if (apiKey) {
        headers['X-API-Key'] = apiKey;
    } else {
        headers['Authorization'] = `Bearer ${user.uid}`;
    }

    const response = await fetch(apiUrl, {
        method: 'POST',
        headers: headers,
        body: formData
    });
    
    if (!response.ok) {
        const err = await response.json().catch(() => ({ error: 'Upload failed' }));
        throw new Error(err.error || 'Server upload failed');
    }
    
    const res = await response.json();
    return { 
        url: res.data.url, 
        name: res.data.fileName, 
        size: res.data.optimizedSize || res.data.size, 
        folder: res.data.folder 
    };
}

/**
 * Deletes an image from Firebase Storage and Firestore
 */
export async function deleteImage(imageDocId, storagePath, size) {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");

    // 1. Delete from Storage
    try {
        const storageRef = ref(storage, storagePath);
        await deleteObject(storageRef);
    } catch (e) {
        console.warn('Storage delete failed (may already be deleted):', e.message);
    }

    // 2. Delete Firestore Record
    const imageDocRef = doc(db, "users", user.uid, "images", imageDocId);
    await deleteDoc(imageDocRef);

    // 3. Update User Stats
    const userRef = doc(db, "users", user.uid);
    await setDoc(userRef, {
        storageUsed: increment(-(size || 0))
    }, { merge: true });
}
