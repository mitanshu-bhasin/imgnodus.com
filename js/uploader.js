import { db, storage, auth } from './firebase-config.js';
import { ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";
import { doc, setDoc, updateDoc, increment, collection, addDoc, deleteDoc, serverTimestamp, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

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
async function convertToWebP(file) {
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
                }, 'image/webp', 0.85);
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
export async function uploadImage(file, folder = 'root', useApi = false, apiKey = null) {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");

    // ALWAYS use the Moderation API (Worker) to ensure AI scanning
    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', folder === 'root' ? '' : folder);
    
    // We send to the Worker which acts as a proxy + AI scanner
    const moderatorUrl = 'https://img-moderator.mfskufgu.workers.dev/v1/upload';
    
    // Use either the provided apiKey or the current session token (if supported by backend)
    // For dashboard, we might need a different auth strategy or just use the current key
    const headers = {};
    if (apiKey) {
        headers['X-API-Key'] = apiKey;
    } else {
        // If no API key, we use a default or handle guest
        headers['Authorization'] = `Bearer ${user.uid}`; // Assuming worker handles internal auth
    }

    const response = await fetch(moderatorUrl, {
        method: 'POST',
        headers: headers,
        body: formData
    });
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Moderation/Upload failed');
    }
    
    const res = await response.json();
    return { 
        url: res.data.url, 
        name: res.data.fileName, 
        size: res.data.optimizedSize, 
        folder: res.data.folder 
    };

    return { url: downloadURL, shortId, name: fileName, size: webpBlob.size, folder };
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
