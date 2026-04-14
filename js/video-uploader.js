/**
 * ImgNodus Video Infrastructure Uploader
 * Handles high-bandwidth video assets via Appwrite & Cloudflare VDN
 */

const VIDEO_BUCKET_ID = '69de2e01002d45c83374'; // Updated verified bucket ID
const ALLOWED_EXTENSIONS = ['mp4', 'mov', 'avi', 'mkv', 'webm'];
const MAX_VIDEO_SIZE = 500 * 1024 * 1024; // 500MB Free limit

export async function uploadVideo(file, onStatus = () => {}) {
    const env = window._env_ || {};
    
    // Fallback to verified production defaults if window._env_ is not loaded or missing keys
    const APPWRITE_ENDPOINT = env.APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1';
    const APPWRITE_PROJECT = env.APPWRITE_PROJECT || '69dd8d44001cc2dacc9a';
    const APPWRITE_KEY = env.APPWRITE_KEY || 'standard_a75239d946c4573f0521218be390c0bd4e8e9de4fe106465313055a58b8c4de38be4cf81ae7e4b16c1acad1c73b740f60ce9c2e6d2076ff3ecb573f088eac16c9d1d7b20c381c7cb6362714e68e5f4dcb886b74126a8a8aafa2a9870386a4d66797f613683790c1054f70ecf0619e6c460365b0f81606f53d90560d9988c5922';

    // 1. Validation
    const extension = file.name.split('.').pop().toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
        throw new Error(`Unsupported video format: .${extension}. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
    }

    if (file.size > MAX_VIDEO_SIZE) {
        throw new Error(`Video too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Max limit is 500MB.`);
    }

    onStatus({ type: 'uploading', message: 'Streaming to Video Infrastructure...' });

    // 2. Prepare Appwrite Upload
    const formData = new FormData();
    formData.append('fileId', 'unique()'); // Auto-generate ID
    formData.append('file', file);
    
    // We can also set permissions if needed
    formData.append('permissions[]', 'read("any")');

    const uploadUrl = `${APPWRITE_ENDPOINT}/storage/buckets/${VIDEO_BUCKET_ID}/files`;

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
            console.error("Appwrite Upload Error:", errorData);
            throw new Error(errorData.message || "Video upload failed");
        }

        const data = await response.json();
        
        // 3. Construct Proxy/Embed URLs
        // Format: /v1/view/:bucketId/:fileId
        const proxyBase = env.API_VID || 'https://video.imgnodus.com/v1';
        const embedUrl = `${proxyBase}/view/${VIDEO_BUCKET_ID}/${data.$id}`;

        return {
            id: data.$id,
            name: data.name,
            size: data.sizeOriginal,
            type: data.mimeType,
            url: embedUrl,
            directUrl: embedUrl, // Served via Cloudflare Worker
            appwriteId: data.$id
        };
    } catch (err) {
        console.error("Video Infrastructure Error:", err);
        throw err;
    }
}

/**
 * Generates an HTML5 video embed snippet
 */
export function getVideoEmbedSnippet(url, title) {
    return `<video controls width="100%" poster="${url}/thumbnail">
    <source src="${url}" type="video/mp4">
    Your browser does not support the video tag.
</video>`;
}

export async function deleteVideo(fileId) {
    const env = window._env_ || {};
    const APPWRITE_ENDPOINT = env.APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1';
    const APPWRITE_PROJECT = env.APPWRITE_PROJECT || '69dd8d44001cc2dacc9a';
    const APPWRITE_KEY = env.APPWRITE_KEY || 'standard_a75239d946c4573f0521218be390c0bd4e8e9de4fe106465313055a58b8c4de38be4cf81ae7e4b16c1acad1c73b740f60ce9c2e6d2076ff3ecb573f088eac16c9d1d7b20c381c7cb6362714e68e5f4dcb886b74126a8a8aafa2a9870386a4d66797f613683790c1054f70ecf0619e6c460365b0f81606f53d90560d9988c5922';

    const deleteUrl = `${APPWRITE_ENDPOINT}/storage/buckets/${VIDEO_BUCKET_ID}/files/${fileId}`;

    const response = await fetch(deleteUrl, {
        method: 'DELETE',
        headers: {
            'X-Appwrite-Project': APPWRITE_PROJECT,
            'X-Appwrite-Key': APPWRITE_KEY
        }
    });

    if (!response.ok && response.status !== 404) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete video from storage");
    }

    return true;
}
