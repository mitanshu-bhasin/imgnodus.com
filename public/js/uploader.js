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
 * Uploads an image to the ImgNodus Moderation Worker
 * @param {File} file - The image file to upload
 * @param {string} folder - The folder path (default: 'root')
 * @param {boolean} useApi - Not used anymore, we always route through moderator
 * @param {string} apiKey - Optional API key
 */
export async function uploadImage(file, folder = 'root', useApi = false, apiKey = null) {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");

    const formData = new FormData();
    formData.append('image', file);
    formData.append('folder', folder === 'root' ? '' : folder);
    
    // The AI Moderation Worker acts as the gateway
    const moderatorUrl = 'https://img-moderator.mfskufgu.workers.dev/v1/upload';
    
    const headers = {};
    if (apiKey) {
        headers['X-API-Key'] = apiKey;
    } else {
        // Dashboard uploads use the Firebase UID for identification in the worker
        headers['Authorization'] = `Bearer ${user.uid}`;
    }

    // Optional: Point to local API if needed (e.g. via X-Proxy-Target)
    // headers['X-Proxy-Target'] = 'http://localhost:5000/v1/upload';

    try {
        const response = await fetch(moderatorUrl, {
            method: 'POST',
            headers: headers,
            body: formData
        });
        
        if (!response.ok) {
            let errorData;
            try {
                errorData = await response.json();
            } catch(e) {
                throw new Error(`Upload failed (${response.status}): ${response.statusText}`);
            }
            throw new Error(errorData.error || errorData.message || 'Moderation/Upload failed');
        }
        
        const res = await response.json();
        return { 
            url: res.data.url, 
            name: res.data.fileName, 
            size: res.data.optimizedSize || file.size, 
            folder: res.data.folder || folder 
        };
    } catch (err) {
        console.error('Uploader Error:', err);
        throw err;
    }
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
        console.warn('Storage delete failed:', e.message);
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
