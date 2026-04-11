import { auth, db } from './firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    doc, 
    onSnapshot, 
    collection, 
    query, 
    orderBy, 
    limit,
    updateDoc,
    deleteField
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { uploadImage } from './uploader.js';

// UI Elements
const storageBar = document.getElementById('storageBar');
const bandwidthBar = document.getElementById('bandwidthBar');
const storageUsedText = document.getElementById('storageUsedText');
const bandwidthUsedText = document.getElementById('bandwidthUsedText');
const userEmailText = document.getElementById('userEmail');
const apiKeyPreview = document.getElementById('apiKeyPreview');
const apiKeyListContainer = document.getElementById('apiKeyList');
const generateKeyBtn = document.getElementById('generateKeyBtn');
const imageList = document.getElementById('imageList');

let userApiKeys = [];
let currentUid = '';

// Navigation Logic
document.querySelectorAll('[data-section]').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
        e.preventDefault();
        const section = trigger.getAttribute('data-section');
        switchSection(section);
    });
});

function switchSection(sectionId) {
    // Update Sidebar
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-section') === sectionId);
    });

    // Show Section
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.toggle('active', section.id === `section-${sectionId}`);
    });

    // Custom Logic for API Key Section
    if (sectionId === 'api-keys') {
        renderApiKeyList();
    }
}

// Check Auth
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = 'login.html';
    } else {
        userEmailText.textContent = user.email;
        setupDashboardListeners(user);
    }
});

function setupDashboardListeners(user) {
    // 1. Listen to Real-time User Stats & Keys
    onSnapshot(doc(db, "users", user.uid), async (docSnap) => {
        const data = docSnap.data();
        if (data) {
            updateStatsUI(data);
            
            // Handle API Key Migration & Storage
            if (data.apiKey && !data.apiKeys) {
                // Migrate old single key to new array
                const initialKey = {
                    key: data.apiKey,
                    label: 'Default Key',
                    createdAt: new Date(),
                    status: 'active',
                    expiresAt: null
                };
                await updateDoc(doc(db, "users", user.uid), {
                    apiKeys: [initialKey],
                    apiKey: deleteField()
                });
            }
            
            userApiKeys = data.apiKeys || [];
            updateApiKeyPreview();
            if (document.getElementById('section-api-keys').classList.contains('active')) {
                renderApiKeyList();
            }
        }
    });

    // 2. Listen to Recent Images
    const q = query(
        collection(db, "users", user.uid, "images"), 
        orderBy("uploadedAt", "desc"), 
        limit(20)
    );
    
    onSnapshot(q, (snapshot) => {
        renderImages(snapshot.docs.map(doc => doc.data()));
    });
}

function updateStatsUI(data) {
    const storagePercent = (data.storageUsed / data.storageLimit) * 100;
    const bandwidthPercent = (data.bandwidthUsed / data.bandwidthLimit) * 100;

    storageBar.style.width = `${Math.min(storagePercent, 100)}%`;
    bandwidthBar.style.width = `${Math.min(bandwidthPercent, 100)}%`;

    storageUsedText.textContent = (data.storageUsed / (1024 * 1024)).toFixed(2);
    bandwidthUsedText.textContent = (data.bandwidthUsed / (1024 * 1024 * 1024)).toFixed(2);
    
    document.getElementById('storagePercent').textContent = Math.round(storagePercent);
    document.getElementById('bandwidthPercent').textContent = Math.round(bandwidthPercent);
}

function renderImages(images) {
    if (images.length === 0) {
        imageList.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 2rem;">No images uploaded yet.</p>';
        return;
    }

    imageList.innerHTML = images.map(img => `
        <div class="file-item">
            <img src="${img.url}" class="file-preview" alt="Preview">
            <div class="file-info">
                <span class="file-name">${img.originalName}</span>
                <span class="file-meta">WebP • ${(img.size / 1024).toFixed(1)} KB • ${img.uploadedAt ? new Date(img.uploadedAt.toDate()).toLocaleDateString() : 'Just now'}</span>
            </div>
            <div class="action-group">
                <button class="copy-btn" onclick="navigator.clipboard.writeText('${img.url}')">Link</button>
            </div>
        </div>
    `).join('');
}

function updateApiKeyPreview() {
    if (userApiKeys.length > 0) {
        const activeKey = userApiKeys.find(k => k.status === 'active')?.key || '••••••••';
        apiKeyPreview.textContent = activeKey.substring(0, 8) + '••••••••';
    }
}

function renderApiKeyList() {
    if (!apiKeyListContainer) return;

    if (userApiKeys.length === 0) {
        apiKeyListContainer.innerHTML = '<tr><td colspan="6" style="padding: 2rem; text-align: center; color: var(--text-muted);">No API keys found. Create one to get started.</td></tr>';
        return;
    }

    apiKeyListContainer.innerHTML = userApiKeys.map((k, index) => `
        <tr style="border-bottom: 1px solid var(--border);">
            <td style="padding: 1rem; font-weight: 600;">${k.label}</td>
            <td style="padding: 1rem; font-family: monospace; font-size: 0.85rem;">
                <span class="key-mask" id="key-${index}">••••••••••••••••</span>
                <button class="copy-btn" onclick="toggleKeyReveal('${index}', '${k.key}')" style="margin-left: 0.5rem; font-size: 0.7rem;">Reveal</button>
            </td>
            <td style="padding: 1rem;">
                <span class="status-badge ${k.status}" style="padding: 0.25rem 0.6rem; border-radius: 20px; font-size: 0.75rem; font-weight: 600; background: ${k.status === 'active' ? '#dcfce7' : '#fee2e2'}; color: ${k.status === 'active' ? '#166534' : '#991b1b'};">
                    ${k.status.toUpperCase()}
                </span>
            </td>
            <td style="padding: 1rem; font-size: 0.85rem; color: var(--text-muted);">${new Date(k.createdAt?.seconds * 1000 || k.createdAt).toLocaleDateString()}</td>
            <td style="padding: 1rem; font-size: 0.85rem; color: var(--text-muted);">${k.expiresAt ? new Date(k.expiresAt).toLocaleDateString() : 'Never'}</td>
            <td style="padding: 1rem; text-align: right;">
                ${k.status === 'active' ? `<button onclick="window.revokeApiKey('${index}')" style="color: #ef4444; border: none; background: none; cursor: pointer; font-size: 0.85rem; font-weight: 600;">Revoke</button>` : '<span style="color: var(--text-muted);">--</span>'}
            </td>
        </tr>
    `).join('');
}

// Global actions for onclick
window.toggleKeyReveal = (index, key) => {
    const el = document.getElementById(`key-${index}`);
    if (el.textContent.includes('•')) {
        el.textContent = key;
    } else {
        el.textContent = '••••••••••••••••';
    }
};

window.revokeApiKey = async (index) => {
    if (!confirm('Are you sure you want to revoke this key? Current integrations using this key will stop working immediately.')) return;
    
    const updatedKeys = [...userApiKeys];
    updatedKeys[index].status = 'revoked';
    
    await updateDoc(doc(db, "users", auth.currentUser.uid), {
        apiKeys: updatedKeys
    });
};

generateKeyBtn?.addEventListener('click', async () => {
    const label = prompt('Enter a label for this key (e.g. Production, Staging):') || 'New Key';
    const newKey = 'IR_KEY_' + Math.random().toString(36).substr(2, 16).toUpperCase() + '_' + Math.random().toString(36).substr(2, 4).toUpperCase();
    
    const keyObj = {
        key: newKey,
        label: label,
        createdAt: new Date(),
        status: 'active',
        expiresAt: null // Permanent by default as requested
    };

    await updateDoc(doc(db, "users", auth.currentUser.uid), {
        apiKeys: [...userApiKeys, keyObj]
    });
});

// Sidebar Actions: Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
    signOut(auth).then(() => window.location.href = 'index.html');
});
