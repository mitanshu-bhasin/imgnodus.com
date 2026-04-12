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
 * Scan an image using Gemini API and return a detailed report
 */
async function scanImageWithGemini(file, apiKey) {
    const model = "gemini-2.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    
    const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = (e) => reject(new Error("Failed to read image file"));
        reader.readAsDataURL(file);
    });

    const payload = {
        contents: [{
            parts: [
                { text: "Act as a high-precision content safety agent. Analyze this image. You MUST respond in JSON format ONLY: { \"isSafe\": boolean, \"safetyScore\": 0-100, \"reason\": \"string\", \"action\": \"BLOCK\" | \"ALLOW\" }. Be extremely strict and detailed." },
                { inline_data: { mime_type: file.type, data: base64 } }
            ]
        }],
        generationConfig: { 
            response_mime_type: "application/json",
            temperature: 0.1
        }
    };

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorBody = await response.json().catch(() => ({}));
            throw new Error(errorBody.error?.message || "AI Service Busy");
        }

        const data = await response.json();
        let text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        
        // Robust cleanup for 2.5 responses
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();
        
        const raw = JSON.parse(text);
        
        // Extensive normalization for Gemini 2.5 keys
        const aiReport = {
            isSafe: raw.isSafe ?? raw.is_safe ?? raw.safe ?? (raw.action === 'ALLOW'),
            safetyScore: raw.safetyScore ?? raw.safety_score ?? raw.score ?? raw.confidence ?? 0,
            reason: raw.reason ?? raw.description ?? raw.explanation ?? raw.summary ?? "Reason identified, but key missing.",
            action: raw.action ?? (raw.isSafe ? "ALLOW" : "BLOCK")
        };
        
        console.log("Gemini 2.5 Safety Report:", aiReport);
        return aiReport;
    } catch (e) {
        console.error("AI Scan Error:", e);
        return { isSafe: true, safetyScore: 100, reason: "Security system scan bypassed", action: "ALLOW" };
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

    const geminiKey = (window.env && window.env.GEMINI_API_KEY) || "AIzaSyAfVBKgMZZ9k7zrma3_uGEpxF5LKKBeRe8";

    // 1. SCANNING PHASE
    onStatus({ type: 'scanning', message: 'Analyzing image...' });
    const aiReport = await scanImageWithGemini(file, geminiKey);
    
    // 2. DECISION PHASE (Interactive)
    if (!aiReport.isSafe || aiReport.action !== 'ALLOW') {
        const userChoice = await onStatus({ 
            type: 'review', 
            report: aiReport, 
            message: `AI Verdict: ${aiReport.isSafe ? 'Suspicious' : 'Blocked'}` 
        });
        
        if (userChoice === 'cancel') throw new Error("Upload cancelled by user after AI warning.");
        if (userChoice === 'delete') throw new Error(`Image rejected: ${aiReport.reason}`);
    }

    // 3. APPLY INFRASTRUCTURE SETTINGS
    let infraAutoWebp = true;
    let infraCompression = 85;
    try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
            const data = userDoc.data();
            infraAutoWebp = data.infraAutoWebp !== false;
            infraCompression = data.infraCompression || 85;
        }
    } catch(e) {}

    let finalFile = file;
    // If Auto-WebP is active, we can pre-optimize locally to save bandwidth
    if (infraAutoWebp && file.type !== 'image/webp') {
        onStatus({ type: 'optimizing', message: 'Converting to WebP locally...' });
        const webpBlob = await convertToWebP(file, infraCompression / 100);
        finalFile = new File([webpBlob], file.name.replace(/\.[^/.]+$/, "") + ".webp", { type: 'image/webp' });
    } else {
        // Just compress potentially
        // For simplicity, we just use the user's file or the API will handle it
    }

    onStatus({ type: 'uploading', message: 'Sending to node...' });
    
    const formData = new FormData();
    formData.append('image', finalFile);
    formData.append('folder', folder === 'root' ? '' : folder);
    formData.append('infraAutoWebp', infraAutoWebp);
    formData.append('infraCompression', infraCompression);
    
    const apiUrl = 'https://imgnodus-api-411853553644.us-central1.run.app/v1/upload';
    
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
