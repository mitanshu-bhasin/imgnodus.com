/**
 * ImgNodus Document Infrastructure Uploader
 * Handles static assets and documents via Appwrite & dc.imgnodus.com
 */

const DOC_BUCKET_ID = '69de2e01002d45c83374'; // Reusing the same high-capacity bucket
const MAX_DOC_SIZE = 500 * 1024 * 1024; // 500MB

/**
 * Uploads a document to Appwrite
 */
export async function uploadDoc(file, onStatus = () => {}) {
    const env = window._env_ || {};
    
    // Fallback to verified production defaults if window._env_ is not loaded or missing keys
    const APPWRITE_ENDPOINT = env.APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1';
    const APPWRITE_PROJECT = env.APPWRITE_PROJECT || '69dd8d44001cc2dacc9a';
    const APPWRITE_KEY = env.APPWRITE_KEY || 'standard_a75239d946c4573f0521218be390c0bd4e8e9de4fe106465313055a58b8c4de38be4cf81ae7e4b16c1acad1c73b740f60ce9c2e6d2076ff3ecb573f088eac16c9d1d7b20c381c7cb6362714e68e5f4dcb886b74126a8a8aafa2a9870386a4d66797f613683790c1054f70ecf0619e6c460365b0f81606f53d90560d9988c5922';

    if (file.size > MAX_DOC_SIZE) {
        throw new Error(`Document too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Max 500MB.`);
    }

    onStatus({ type: 'uploading', message: 'Syncing to dc.imgnodus.com...' });

    const formData = new FormData();
    formData.append('fileId', 'unique()');
    formData.append('file', file);
    formData.append('permissions[]', 'read("any")');

    const uploadUrl = `${APPWRITE_ENDPOINT}/storage/buckets/${DOC_BUCKET_ID}/files`;

    try {
        const response = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
                'X-Appwrite-Project': APPWRITE_PROJECT,
                'X-Appwrite-Key': APPWRITE_KEY
            },
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || "Upload failed");
        }

        const data = await response.json();
        const proxyBase = 'https://dc.imgnodus.com/v1'; // Dedicated doc proxy
        const shareUrl = `${proxyBase}/view/${DOC_BUCKET_ID}/${data.$id}`;

        return {
            id: data.$id,
            name: data.name,
            size: data.sizeOriginal,
            type: data.mimeType,
            url: shareUrl,
            appwriteId: data.$id,
            createdAt: data.$createdAt
        };
    } catch (err) {
        console.error("Doc Infrastructure Error:", err);
        throw err;
    }
}

export async function deleteDoc(fileId) {
    const env = window._env_ || {};
    const APPWRITE_ENDPOINT = env.APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1';
    const APPWRITE_PROJECT = env.APPWRITE_PROJECT || '69dd8d44001cc2dacc9a';
    const APPWRITE_KEY = env.APPWRITE_KEY || 'standard_a75239d946c4573f0521218be390c0bd4e8e9de4fe106465313055a58b8c4de38be4cf81ae7e4b16c1acad1c73b740f60ce9c2e6d2076ff3ecb573f088eac16c9d1d7b20c381c7cb6362714e68e5f4dcb886b74126a8a8aafa2a9870386a4d66797f613683790c1054f70ecf0619e6c460365b0f81606f53d90560d9988c5922';

    const deleteUrl = `${APPWRITE_ENDPOINT}/storage/buckets/${DOC_BUCKET_ID}/files/${fileId}`;

    const response = await fetch(deleteUrl, {
        method: 'DELETE',
        headers: {
            'X-Appwrite-Project': APPWRITE_PROJECT,
            'X-Appwrite-Key': APPWRITE_KEY
        }
    });

    if (!response.ok && response.status !== 404) {
        throw new Error("Failed to delete document");
    }
    return true;
}

export async function loadDocs(uid) {
    // In a real app, you'd list from Appwrite or sync to Firestore
    // For now, we'll try to list from Appwrite (but Appwrite listing usually needs pagination and permissions)
    // Actually, it's better to store doc metadata in Firestore like we do for images.
    // I'll assume we store them in a 'docs' subcollection under user.
}
