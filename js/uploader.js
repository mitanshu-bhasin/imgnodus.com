import { db, storage, auth } from './firebase-config.js';
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";
import { doc, updateDoc, increment, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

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
                    resolve(blob || file); // Fallback to original if blob creation fails
                }, 'image/webp', 0.85); // 0.85 quality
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
 */
export async function uploadImage(file, onProgress) {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");

    console.log("Original file size:", (file.size / 1024).toFixed(2), "KB");
    
    // 1. Convert to WebP
    const webpBlob = await convertToWebP(file);
    console.log("WebP size:", (webpBlob.size / 1024).toFixed(2), "KB");

    // 2. Upload to Storage
    const fileName = `${Date.now()}_${file.name.replace(/\.[^/.]+$/, "")}.webp`;
    const storageRef = ref(storage, `users/${user.uid}/${fileName}`);
    
    await uploadBytes(storageRef, webpBlob);
    const downloadURL = await getDownloadURL(storageRef);

    // 3. Update Firestore (User stats + Image record)
    const userRef = doc(db, "users", user.uid);
    const imageRecordRef = collection(db, "users", user.uid, "images");

    await addDoc(imageRecordRef, {
        name: fileName,
        originalName: file.name,
        url: downloadURL,
        size: webpBlob.size,
        type: 'image/webp',
        uploadedAt: serverTimestamp()
    });

    await updateDoc(userRef, {
        storageUsed: increment(webpBlob.size)
    });

    return { url: downloadURL, name: fileName, size: webpBlob.size };
}
