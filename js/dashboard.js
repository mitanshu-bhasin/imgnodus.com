import { auth, db } from './firebase-config.js';
import { onAuthStateChanged, signOut, sendEmailVerification, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import {
    doc, onSnapshot, collection, query, orderBy, limit, where,
    setDoc, deleteField, getDocs, addDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { uploadImage, deleteImage } from './uploader.js';

// ── UI Elements ──
const storageBar = document.getElementById('storageBar');
const bandwidthBar = document.getElementById('bandwidthBar');
const storageUsedText = document.getElementById('storageUsedText');
const bandwidthUsedText = document.getElementById('bandwidthUsedText');
const userEmailText = document.getElementById('userEmail');
const apiKeyPreview = document.getElementById('apiKeyPreview');
const apiKeyListContainer = document.getElementById('apiKeyList');
const imageList = document.getElementById('imageList');
const SHORT_DOMAIN = 's3.imgnodus.com';
let currentPlatform = localStorage.getItem('imgnodus_platform') || 'linux';

let userApiKeys = [];
let currentFolder = '';
let userFolders = [];
let currentUserData = null;

// ── Navigation ──
const sidebar = document.querySelector('.sidebar');
const mobileMenuTab = document.getElementById('mobileMenuTab');
const closeSidebar = document.getElementById('closeSidebar');

if (mobileMenuTab) {
    mobileMenuTab.addEventListener('click', () => {
        sidebar.classList.add('mobile-active');
    });
}

if (closeSidebar) {
    closeSidebar.addEventListener('click', () => {
        sidebar.classList.remove('mobile-active');
    });
}

document.querySelectorAll('[data-section]').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
        e.preventDefault();
        sidebar.classList.remove('mobile-active'); // Close on navigation
        switchSection(trigger.getAttribute('data-section'));
    });
});

function switchSection(sectionId) {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-section') === sectionId);
    });
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.toggle('active', section.id === `section-${sectionId}`);
    });
    if (sectionId === 'api-keys') renderApiKeyList();
    if (sectionId === 'storage') setupBYOSListeners();
    if (sectionId === 'settings') {
        const upgradeInSettings = document.getElementById('upgradePlanBtnInSettings');
        if (upgradeInSettings) upgradeInSettings.onclick = (e) => { e.preventDefault(); if (window.openUpgrade) window.openUpgrade(); };
    }
}

// ── Auth Check ──
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = 'login.html';
    } else {
        if (userEmailText) userEmailText.textContent = user.email;
        setupDashboardListeners(user);
        setupUploadListeners();
    }
});

// ── Upgrade to Pro / WhatsApp ──
const upgradeBtn = document.getElementById('upgradeBtn');
if (upgradeBtn) {
    upgradeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const user = auth.currentUser;
        if (!user) return;

        // Get user details for the message
        const userName = document.getElementById('userName').textContent;
        const userEmail = user.email;
        const userUID = user.uid;

        const message = `Hello ImgNodus Support, I want to upgrade to the PRO plan.\n\nDetails:\n- Name: ${userName}\n- Email: ${userEmail}\n- UID: ${userUID}`;
        const whatsappUrl = `https://wa.me/918076108584?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
    });
}

function setupDashboardListeners(user) {
    // Listen to user document
    onSnapshot(doc(db, "users", user.uid), async (docSnap) => {
        if (!docSnap.exists()) {
            await setDoc(doc(db, "users", user.uid), {
                email: user.email || '', phoneNumber: user.phoneNumber || '', uid: user.uid,
                storageUsed: 0, bandwidthUsed: 0,
                tier: 'free',
                maxUploadSize: 31457280, // 30MB
                storageLimit: 524288000, // 500MB
                bandwidthLimit: 10737418240, // 10GB
                apiKeys: [], folders: ['root'],
                profileCompleted: false,
                safetyScore: 100,
                accountStatus: 'active',
                createdAt: new Date().toISOString()
            });
            return;
        }

        currentUserData = docSnap.data();

        // Auto-fix if fields missing
        if (currentUserData.safetyScore === undefined) {
            await setDoc(doc(db, "users", user.uid), { safetyScore: 100, accountStatus: 'active' }, { merge: true });
        }

        const data = currentUserData;
        const safetyScoreValue = document.getElementById('safetyScoreValue');
        const accountStatusBadge = document.getElementById('accountStatusBadge');
        const safetyScoreBar = document.getElementById('safetyScoreBar');

        if (safetyScoreValue) {
            const score = data.safetyScore ?? 100;
            safetyScoreValue.textContent = score;
            safetyScoreValue.style.color = score >= 90 ? '#22c55e' : (score >= 80 ? '#f59e0b' : '#ef4444');
            if (safetyScoreBar) safetyScoreBar.style.width = `${score}%`;
        }

        if (accountStatusBadge) {
            const status = data.accountStatus ?? 'active';
            accountStatusBadge.textContent = status.toUpperCase();
            accountStatusBadge.style.color = status === 'active' ? '#22c55e' : '#ef4444';
            accountStatusBadge.style.background = status === 'active' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)';
        }

        const profileSetupModal = document.getElementById('profileSetupModal');
        const welcomeModal = document.getElementById('welcomeModal');

        // Check if Profile is Completed
        if (!data.profileCompleted) {
            if (profileSetupModal) profileSetupModal.style.display = 'flex';
        } else {
            if (profileSetupModal) profileSetupModal.style.display = 'none';
        }

        // Setup generic top nav elements
        const userName = data.fullName || 'Developer';
        if (document.getElementById('userName')) document.getElementById('userName').textContent = userName;
        if (document.getElementById('topNavAvatar')) document.getElementById('topNavAvatar').src = data.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${userName}`;
        document.getElementById('settingsAvatar').src = data.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${userName}`;

        // Settings page inputs
        document.getElementById('settingsName').value = data.fullName || '';
        document.getElementById('settingsDOB').value = data.dob || '';
        document.getElementById('settingsSource').value = data.source || '';
        if (document.getElementById('infraAutoWebp')) document.getElementById('infraAutoWebp').checked = data.infraAutoWebp !== false;
        if (document.getElementById('infraCompression')) {
            document.getElementById('infraCompression').value = data.infraCompression || 85;
            document.getElementById('infraCompressionVal').textContent = (data.infraCompression || 85) + '%';
        }

        // Email Verification Badge
        const badge = document.getElementById('emailVerifiedBadge');
        if (user.email) {
            document.getElementById('userEmail').textContent = user.email;
            if (user.emailVerified) {
                badge.innerHTML = '<span style="color: #22c55e"><i data-lucide="check-circle" size="12"></i> Verified</span>';
            } else {
                badge.innerHTML = '<span style="color: #ef4444; display:inline-flex; align-items:center; gap:4px;"><i data-lucide="alert-circle" size="12"></i> Unverified Email</span> <button id="resendVerifBtn" style="margin-left: 10px; font-size: 10px; padding: 3px 8px; border-radius: 4px; border: 1px solid #ef4444; background: white; color: #ef4444; cursor: pointer; transition: 0.2s;">Resend Link</button>';

                setTimeout(() => {
                    const rBtn = document.getElementById('resendVerifBtn');
                    if (rBtn) {
                        rBtn.onclick = async () => {
                            rBtn.innerText = "Sending...";
                            rBtn.disabled = true;
                            try {
                                await sendEmailVerification(auth.currentUser);
                                window.showToast("Verification link sent! Check your inbox.", "success");
                                rBtn.innerText = "Sent";
                            } catch (e) {
                                window.showToast("Error: " + e.message, "error");
                                rBtn.innerText = "Resend Link";
                                rBtn.disabled = false;
                            }
                        };
                    }
                }, 100);
            }
        } else if (user.phoneNumber) {
            document.getElementById('userEmail').textContent = user.phoneNumber;
            badge.innerHTML = '<span style="color: #22c55e"><i data-lucide="smartphone" size="12"></i> Verified Phone</span>';
        }
        if (window.lucide) window.lucide.createIcons();

        updateStatsUI(data);

        // Migrate old single apiKey format
        if (data.apiKey && !data.apiKeys) {
            await setDoc(doc(db, "users", user.uid), {
                apiKeys: [{ key: data.apiKey, label: 'Default Key', createdAt: Date.now(), status: 'active', expiresAt: null }],
                apiKey: deleteField()
            }, { merge: true });
            return;
        }

        userApiKeys = data.apiKeys || [];
        userFolders = data.folders || [];
        updateApiKeyPreview();
        renderFolderSelector();

        if (document.getElementById('section-api-keys')?.classList.contains('active')) {
            renderApiKeyList();
        }
    });

    // Listen to images
    loadImages(user.uid);
}

function loadImages(uid, folder = null) {
    let q;
    if (folder && folder !== 'all') {
        q = query(
            collection(db, "users", uid, "images"),
            where("folder", "==", folder),
            orderBy("uploadedAt", "desc"),
            limit(50)
        );
    } else {
        q = query(
            collection(db, "users", uid, "images"),
            orderBy("uploadedAt", "desc"),
            limit(50)
        );
    }
    onSnapshot(q, (snapshot) => {
        const images = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

        // Background Migration: Generate shortIds for images that don't have them
        images.forEach(async (img) => {
            if (!img.shortId) {
                console.log(`Migrating image ${img.id} to shortId...`);
                try {
                    // We need a unique 7-char ID. Simple random for now.
                    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
                    let sid = '';
                    for (let i = 0; i < 7; i++) sid += chars.charAt(Math.floor(Math.random() * chars.length));

                    const user = auth.currentUser;
                    if (!user) return;

                    // 1. Create global mapping
                    await setDoc(doc(db, "short_urls", sid), {
                        fullUrl: img.url,
                        uid: user.uid,
                        migrated: true,
                        uploadedAt: img.uploadedAt || new Date().toISOString()
                    });

                    // 2. Update image record
                    await setDoc(doc(db, "users", user.uid, "images", img.id), {
                        shortId: sid
                    }, { merge: true });
                } catch (e) {
                    console.error('Migration failed for image:', img.id, e);
                }
            }
        });

        renderImages(images);
    });
}

// ── Folder Management ──
function renderFolderSelector() {
    const folderBar = document.getElementById('folderBar');
    if (!folderBar) return;

    folderBar.innerHTML = `
        <div class="folder-tabs">
            <button class="folder-tab ${currentFolder === 'all' ? 'active' : ''}" data-folder="all">
                <i data-lucide="layers" size="14"></i> All
            </button>
            <button class="folder-tab ${currentFolder === '' ? 'active' : ''}" data-folder="">
                <i data-lucide="home" size="14"></i> General
            </button>
            ${userFolders.map(f => `
                <button class="folder-tab ${currentFolder === f ? 'active' : ''}" data-folder="${f}">
                    <i data-lucide="folder" size="14"></i> ${f}
                </button>
            `).join('')}
            <button class="folder-tab new-folder-btn" id="newFolderBtn">
                <i data-lucide="folder-plus" size="14"></i> New
            </button>
        </div>
    `;
    if (window.lucide) window.lucide.createIcons();

    // Folder tab clicks
    folderBar.querySelectorAll('[data-folder]').forEach(tab => {
        tab.addEventListener('click', () => {
            currentFolder = tab.dataset.folder;
            renderFolderSelector();
            loadImages(auth.currentUser.uid, currentFolder === 'all' ? null : currentFolder);
        });
    });

    // New folder button
    document.getElementById('newFolderBtn')?.addEventListener('click', async () => {
        const name = prompt('Enter folder name (letters, numbers, hyphens):');
        if (!name) return;
        const clean = name.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
        if (!clean || userFolders.includes(clean)) {
            window.showToast('Invalid or duplicate folder name.');
            return;
        }
        const newFolders = [...userFolders, clean];
        await setDoc(doc(db, "users", auth.currentUser.uid), { folders: newFolders }, { merge: true });
        currentFolder = clean;
        renderFolderSelector();
        loadImages(auth.currentUser.uid, currentFolder);
    });
}

// ── Upload Logic ──
// ── Safety System Helpers ──
async function handleSafetyPenalty(uid) {
    try {
        const userRef = doc(db, "users", uid);
        const newScore = (currentUserData.safetyScore || 100) - 5;

        const updates = {
            safetyScore: newScore
        };

        if (newScore < 80) {
            updates.accountStatus = 'suspended';
            window.showToast("CRITICAL: Safety score below 80. Account Suspended.", "error");
        } else {
            window.showToast(`Violation Warning: Safety Score -5 (Current: ${newScore})`, "warning");
        }

        await setDoc(userRef, updates, { merge: true });
    } catch (e) {
        console.error("Failed to apply safety penalty:", e);
    }
}

async function setupUploadListeners() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    if (!dropZone || !fileInput) return;

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '#3395ff';
        dropZone.style.background = '#f0f7ff';
    });
    dropZone.addEventListener('dragleave', () => {
        dropZone.style.borderColor = '';
        dropZone.style.background = '';
    });
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '';
        dropZone.style.background = '';
        if (e.dataTransfer.files.length) handleUpload(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) handleUpload(e.target.files[0]);
        fileInput.value = '';
    });
}

async function handleUpload(file) {
    const dropZone = document.getElementById('dropZone');

    // Tier-based size check
    const maxFileSize = currentUserData?.maxUploadSize || (5 * 1024 * 1024); // Default to 5MB if not set
    const tierName = currentUserData?.tier || 'free';

    if (!file.type.startsWith('image/')) { window.showToast('Please upload an image file.'); return; }
    if (file.size > maxFileSize) {
        window.showToast(`Max file size for ${tierName.toUpperCase()} accounts is ${(maxFileSize / (1024 * 1024)).toFixed(0)}MB.`, 'error');
        return;
    }

    const origHTML = dropZone.innerHTML;
    const uploadFolder = currentFolder === 'all' ? '' : currentFolder;

    // Set initial loading state
    dropZone.innerHTML = `
        <div style="color: var(--primary); margin-bottom: 1rem;"><i data-lucide="loader" size="48" class="spin"></i></div>
        <h3>Preparing Upload...</h3>
        <p style="font-size: 0.875rem; color: var(--text-muted);">${file.name} → ${file.type ? file.type.split('/')[1].toUpperCase() : 'IMG'}</p>
    `;
    if (window.lucide) window.lucide.createIcons();

    try {
        const useApi = !!(currentUserData?.byosBucket);
        const activeKey = userApiKeys.find(k => k.status === 'active')?.key;

        if (useApi && !activeKey) {
            throw new Error("BYOS active but no active API key found. Create one in 'API Keys' section.");
        }

        // 🚨 SAFETY CHECK: Block suspended users
        if (currentUserData && currentUserData.accountStatus === 'suspended') {
            throw new Error("ACCOUNT SUSPENDED: Your safety score is below 80. Uploads are disabled due to repeated policy violations.");
        }

        // Call uploadImage with a status update callback for multi-stage feedback
        const result = await uploadImage(file, uploadFolder, useApi, activeKey, async (status) => {
            if (status.type === 'scanning') {
                dropZone.innerHTML = `
                    <div style="color: #7c3aed; margin-bottom: 1rem;"><i data-lucide="shield-check" size="48"></i></div>
                    <h3>Vision AI Scan...</h3>
                    <p style="font-size: 0.875rem; color: var(--text-muted);">${status.message}</p>
                `;
            } else if (status.type === 'review') {
                // ⚠️ PENALTY SYSTEM: Deduct -5 from safety score
                await handleSafetyPenalty(auth.currentUser.uid);

                return new Promise((resolve) => {
                    const isHardBlock = !status.report.isSafe || status.report.safetyScore < 40;

                    dropZone.innerHTML = `
                        <div style="color: #ef4444; margin-bottom: 1.5rem;">
                            <i data-lucide="shield-alert" size="56"></i>
                        </div>
                        <h3>Policy Violation Detected</h3>
                        <p style="font-size: 0.875rem; color: var(--text-muted); margin-bottom: 1.5rem; padding: 0 1rem; line-height: 1.4;">
                            Vision AI Analysis: <b>${status.report.reason}</b><br>
                            Safety Score: <b>${status.report.safetyScore}%</b>
                        </p>
                        <div style="display: flex; gap: 10px; justify-content: center; width: 100%;">
                            <button id="aiDeleteBtn" style="width: 100%; max-width: 200px; padding: 12px; border-radius: 10px; background: #ef4444; color: white; border: none; font-weight: 600; cursor: pointer; transition: 0.2s;">Discard & Cancel</button>
                        </div>
                    `;
                    if (window.lucide) window.lucide.createIcons();

                    document.getElementById('aiDeleteBtn').onclick = (e) => {
                        e.stopPropagation();
                        resolve('delete');
                    };
                });
            } else if (status.type === 'uploading') {
                dropZone.innerHTML = `
                    <div style="color: var(--primary); margin-bottom: 1rem;"><i data-lucide="upload-cloud" size="48" class="spin"></i></div>
                    <h3>Uploading to /${uploadFolder}...</h3>
                    <p style="font-size: 0.875rem; color: var(--text-muted);">${status.message}</p>
                `;
            }
            if (window.lucide) window.lucide.createIcons();
        });

        dropZone.innerHTML = `
            <div style="color: #22c55e; margin-bottom: 1rem;"><i data-lucide="check-circle" size="48"></i></div>
            <h3>Upload Successful!</h3>
            <p style="font-size: 0.875rem; color: var(--text-muted);">/${uploadFolder} • ${result.name ? result.name.split('.').pop().toUpperCase() : 'IMG'} • ${(result.size / 1024).toFixed(1)} KB</p>
        `;
        if (window.lucide) window.lucide.createIcons();
        setTimeout(() => { dropZone.innerHTML = origHTML; if (window.lucide) window.lucide.createIcons(); }, 4000);
    } catch (err) {
        console.error('Upload failed:', err);
        dropZone.innerHTML = origHTML;
        if (window.lucide) window.lucide.createIcons();
        window.showToast('Upload failed: ' + err.message);
    }
}

// ── Stats ──
function updateStatsUI(data) {
    // --- Safety & Status Banner Logic ---
    const bannerContainer = document.getElementById('dashboardBanners');
    if (bannerContainer) {
        bannerContainer.innerHTML = ''; // Clear old banners
        
        // Suspension Banner
        if (data.accountStatus === 'suspended') {
            const banner = document.createElement('div');
            banner.className = 'dashboard-banner danger';
            banner.innerHTML = `
                <i data-lucide="shield-off"></i>
                <div class="banner-content">
                    <h4>Account Suspended</h4>
                    <p>Your access has been restricted due to policy violations. <a href="contact.html">Contact appeals department</a></p>
                </div>
            `;
            bannerContainer.appendChild(banner);
        } 
        // Safety Warning Banner
        else if (data.safetyScore < 90) {
            const banner = document.createElement('div');
            banner.className = 'dashboard-banner warning';
            banner.innerHTML = `
                <i data-lucide="shield-alert"></i>
                <div class="banner-content">
                    <h4>Safety Warning (${data.safetyScore}%)</h4>
                    <p>Your account is flagged for review. Please ensure you follow all <a href="legal.html">Community Guidelines</a>.</p>
                </div>
            `;
            bannerContainer.appendChild(banner);
        }

        if (window.lucide) window.lucide.createIcons();
    }

    const sLimit = data.storageLimit || 524288000;
    const bLimit = data.bandwidthLimit || 10737418240;

    const sp = ((data.storageUsed || 0) / sLimit) * 100;
    const bp = ((data.bandwidthUsed || 0) / bLimit) * 100;

    if (storageBar) storageBar.style.width = `${Math.min(sp, 100)}%`;
    if (bandwidthBar) bandwidthBar.style.width = `100%`;

    if (storageUsedText) storageUsedText.textContent = ((data.storageUsed || 0) / (1024 * 1024)).toFixed(2);
    if (bandwidthUsedText) bandwidthUsedText.textContent = "Unlimited";

    // Limits
    const slt = document.getElementById('storageLimitText');
    const blt = document.getElementById('bandwidthLimitText');
    if (slt) slt.textContent = (sLimit / (1024 * 1024)).toFixed(0);
    if (blt) blt.textContent = "∞";

    const spe = document.getElementById('storagePercent');
    const bpe = document.getElementById('bandwidthPercent');
    if (spe) spe.textContent = Math.round(sp);
    if (bpe) bpe.textContent = "100";

    // Tier Display
    const tierBadge = document.getElementById('emailVerifiedBadge');
    if (tierBadge) {
        const tier = (data.tier || 'free').toUpperCase();
        tierBadge.textContent = tier + ' PLAN';
        tierBadge.style.color = tier === 'FREE' ? '#3395ff' : tier === 'PRO' ? '#7c3aed' : '#f59e0b';
    }

    // New Pro logic
    const isPro = data.tier === 'pro';
    const upgradeBtns = [
        document.getElementById('upgradeBtn'),
        document.getElementById('upgradePlanBtn'),
        document.getElementById('upgradePlanBtnInSettings')
    ];

    upgradeBtns.forEach(btn => {
        if (btn) btn.style.display = isPro ? 'none' : 'flex';
    });

    const planTierBadge = document.getElementById('planTierBadge');
    const proExpiryElement = document.getElementById('proExpiryDate');
    const planDescription = document.getElementById('planDescription');

    if (planTierBadge) {
        planTierBadge.textContent = isPro ? 'Pro Plan Active' : 'Free Plan';
        planTierBadge.style.background = isPro ? 'rgba(124, 58, 237, 0.1)' : 'rgba(37, 99, 235, 0.1)';
        planTierBadge.style.color = isPro ? '#7c3aed' : '#2563eb';
    }

    if (proExpiryElement && isPro && data.proExpiry) {
        proExpiryElement.style.display = 'inline-block';
        const date = new Date(data.proExpiry);
        proExpiryElement.innerHTML = `Expires on: <b>${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</b>`;
    }

    if (planDescription) {
        planDescription.textContent = isPro
            ? 'You have unlimited storage and worldwide CDN delivery active.'
            : 'You are currently on the free trial with 500MB storage.';
    }
}

// ── Image List ──
function renderImages(images) {
    if (!imageList) return;
    if (images.length === 0) {
        imageList.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 2rem;">No images in this folder.</p>';
        return;
    }
    imageList.innerHTML = images
        .filter(img => img.status !== 'suspended' && img.status !== 'blocked' && !img.illegalContent)
        .map(img => {
            const displayUrl = img.shortId ? `https://${SHORT_DOMAIN}/${img.shortId}` : img.url;

            return `
        <div class="file-item">
            <img src="${img.url}" class="file-preview" alt="Preview" loading="lazy">
            <div class="file-info">
                <span class="file-name">${img.originalName || img.name}</span>
                <span class="file-meta">
                    ${img.originalName ? img.originalName.split('.').pop().toUpperCase() : (img.name ? img.name.split('.').pop().toUpperCase() : 'IMG')} • ${(img.size / 1024).toFixed(1)} KB
                    ${img.folder && img.folder !== '' ? `• <span style="color: var(--primary);">/${img.folder}</span>` : ''}
                    ${img.shortId ? `• <span style="color: #22c55e;">Masked Active</span>` : ''}
                </span>
            </div>
            <div class="action-group">
                <button class="copy-btn viewer-link-btn" data-viewer-url="https://xp.imgnodus.com/${img.shortId || img.id}" title="Copy Viewer Link" style="background: #fdf2f8; color: #db2777; border-color: #fce7f3;"><i data-lucide="eye"></i> Viewer Link</button>
                <button class="copy-btn" data-embed-url="${displayUrl}" data-embed-name="${img.originalName || img.name}" title="Embed Snippets"><i data-lucide="code"></i> Embed</button>
                <button class="copy-btn" data-copy-url="${displayUrl}" title="Copy Direct Link"><i data-lucide="link"></i></button>
                <button class="copy-btn" data-download-url="${img.url}" data-download-name="${img.originalName || img.name}" style="background: var(--bg-light); color: var(--text-main);" title="Download"><i data-lucide="download"></i></button>
                <button class="copy-btn" data-delete-id="${img.id}" data-delete-path="${img.storagePath || `users/${auth.currentUser?.uid}/${img.name}`}" data-delete-size="${img.size}" style="background: #fee2e2; color: #ef4444;" title="Delete"><i data-lucide="trash-2"></i></button>
            </div>
        </div>
    `}).join('');
    if (window.lucide) window.lucide.createIcons();

    // Copy viewer link
    imageList.querySelectorAll('.viewer-link-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            navigator.clipboard.writeText(btn.dataset.viewerUrl).then(() => {
                const orig = btn.innerHTML;
                btn.innerHTML = '<i data-lucide="check"></i> Copied!';
                if (window.lucide) window.lucide.createIcons();
                setTimeout(() => { btn.innerHTML = orig; if (window.lucide) window.lucide.createIcons(); }, 1500);
            });
        });
    });

    // Copy link
    imageList.querySelectorAll('[data-copy-url]').forEach(btn => {
        btn.addEventListener('click', () => {
            navigator.clipboard.writeText(btn.dataset.copyUrl).then(() => {
                const orig = btn.innerHTML;
                btn.innerHTML = '<i data-lucide="check"></i> Copied!';
                if (window.lucide) window.lucide.createIcons();
                setTimeout(() => { btn.innerHTML = orig; if (window.lucide) window.lucide.createIcons(); }, 1500);
            });
        });
    });

    // Download — force download via blob
    imageList.querySelectorAll('[data-download-url]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const orig = btn.innerHTML;
            btn.innerHTML = '<i data-lucide="loader" class="spin"></i>';
            if (window.lucide) window.lucide.createIcons();

            try {
                const response = await fetch(btn.dataset.downloadUrl);
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = btn.dataset.downloadName || 'image';
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                btn.innerHTML = orig;
            } catch (err) {
                console.error(err);
                window.showToast('Download failed! Trying normal link...');
                window.open(btn.dataset.downloadUrl, '_blank');
                btn.innerHTML = orig;
            }
            if (window.lucide) window.lucide.createIcons();
        });
    });

    // Embed Snippet Modal trigger for individual images
    imageList.querySelectorAll('[data-embed-url]').forEach(btn => {
        btn.addEventListener('click', () => {
            const url = btn.dataset.embedUrl;
            const name = btn.dataset.embedName;

            const modal = document.getElementById('snippetsModal');
            if (modal) {
                modal.dataset.currentType = 'individual';
                modal.dataset.currentUrl = url;
                modal.dataset.currentName = name;

                // We'll reuse the OS selection UI but change the content
                const originalModalHTML = modal.innerHTML;
                modal.dataset.originalHTML = originalModalHTML;

                renderIndividualEmbedContent(modal, url, name);
                modal.style.display = 'flex';

                // Re-attach close listener since we replaced HTML
                const closeBtn = document.getElementById('closeEmbedBtn');
                if (closeBtn) {
                    closeBtn.addEventListener('click', () => {
                        modal.style.display = 'none';
                        modal.innerHTML = originalModalHTML;
                        modal.dataset.currentType = '';
                        if (window.lucide) window.lucide.createIcons();
                    });
                }
            }
        });
    });

    function renderIndividualEmbedContent(modal, url, name) {
        const continuation = currentPlatform === 'windows' ? '`' : '\\';

        const htmlSnippet = `<img src="${url}" alt="${name}" loading="lazy">`;
        const markdownSnippet = `![${name}](${url})`;
        const curlSnippet = `curl -O "${url}"`;

        modal.innerHTML = `
        <div class="modal-content" style="background: var(--surface); padding: 2.5rem; border-radius: 20px; width: 650px; box-shadow: var(--shadow-xl); border: 1px solid var(--outline-variant);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h3 style="font-family: 'Space Grotesk', sans-serif; font-size: 1.5rem;">Embed & Scripts</h3>
                <button id="closeEmbedBtn" style="background: none; border: none; cursor: pointer;"><i data-lucide="x"></i></button>
            </div>
            
            <div style="display: flex; gap: 0.5rem; margin-bottom: 2rem; background: var(--surface-alt); padding: 0.4rem; border-radius: 10px;">
                <button class="os-tab-mini ${currentPlatform === 'linux' ? 'active' : ''}" data-os="linux" style="flex: 1; padding: 0.4rem; border-radius: 6px; border: none; background: ${currentPlatform === 'linux' ? 'var(--primary)' : 'transparent'}; color: ${currentPlatform === 'linux' ? 'white' : 'var(--text-muted)'}; cursor: pointer; font-size: 0.75rem; font-weight: 600;">Bash</button>
                <button class="os-tab-mini ${currentPlatform === 'windows' ? 'active' : ''}" data-os="windows" style="flex: 1; padding: 0.4rem; border-radius: 6px; border: none; background: ${currentPlatform === 'windows' ? 'var(--primary)' : 'transparent'}; color: ${currentPlatform === 'windows' ? 'white' : 'var(--text-muted)'}; cursor: pointer; font-size: 0.75rem; font-weight: 600;">PowerShell</button>
            </div>
            
            <div style="margin-bottom: 1rem;">
                <label style="font-weight: 600; font-size: 0.9rem;">HTML</label>
                <input type="text" class="form-input" readonly value='${htmlSnippet}' style="width: 100%; margin-top: 0.5rem;" onclick="this.select();">
            </div>
            <div style="margin-bottom: 1rem;">
                <label style="font-weight: 600; font-size: 0.9rem;">Markdown</label>
                <input type="text" class="form-input" readonly value='${markdownSnippet}' style="width: 100%; margin-top: 0.5rem;" onclick="this.select();">
            </div>
            <div style="margin-bottom: 2rem;">
                <label style="font-weight: 600; font-size: 0.9rem;">cURL (Download)</label>
                <input type="text" class="form-input" readonly value='${curlSnippet}' style="width: 100%; margin-top: 0.5rem;" onclick="this.select();">
            </div>
        </div>
        `;

        if (window.lucide) window.lucide.createIcons();

        // Attach mini-tab listeners
        modal.querySelectorAll('.os-tab-mini').forEach(tab => {
            tab.addEventListener('click', () => {
                currentPlatform = tab.dataset.os;
                localStorage.setItem('imgnodus_platform', currentPlatform);
                renderIndividualEmbedContent(modal, url, name);

                // Re-bind close button
                document.getElementById('closeEmbedBtn').addEventListener('click', () => {
                    modal.style.display = 'none';
                    modal.innerHTML = modal.dataset.originalHTML;
                    modal.dataset.currentType = '';
                });
            });
        });
    }

    // Delete
    imageList.querySelectorAll('[data-delete-id]').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Permanently delete this image?')) return;
            const origBtn = btn.innerHTML;
            btn.innerHTML = '<i data-lucide="loader" class="spin"></i>';
            btn.disabled = true;
            if (window.lucide) window.lucide.createIcons();
            try {
                await deleteImage(btn.dataset.deleteId, btn.dataset.deletePath, Number(btn.dataset.deleteSize));
            } catch (e) {
                console.error('Delete error:', e);
                window.showToast('Delete failed: ' + e.message);
                btn.innerHTML = origBtn;
                btn.disabled = false;
                if (window.lucide) window.lucide.createIcons();
            }
        });
    });
}

// ── API Key Preview ──
function updateApiKeyPreview() {
    if (apiKeyPreview && userApiKeys.length > 0) {
        const activeKey = userApiKeys.find(k => k.status === 'active')?.key || '••••••••';
        apiKeyPreview.textContent = activeKey.substring(0, 8) + '••••••••';
    }
}

// ── API Key List ──
function renderApiKeyList() {
    if (!apiKeyListContainer) return;
    if (userApiKeys.length === 0) {
        apiKeyListContainer.innerHTML = '<tr><td colspan="6" style="padding: 2rem; text-align: center;">No API keys found. Create one to get started.</td></tr>';
        return;
    }
    apiKeyListContainer.innerHTML = userApiKeys.map((k, i) => `
        <tr style="border-bottom: 1px solid var(--border);">
            <td style="padding: 1rem; font-weight: 600;">${k.label}</td>
            <td style="padding: 1rem; font-family: monospace;">
                <span id="key-${i}">••••••••••••••••</span>
                <button class="copy-btn reveal-key-btn" data-idx="${i}" data-keyval="${k.key}" style="margin-left: 0.5rem; font-size: 0.7rem; display: inline-flex;">Reveal</button>
            </td>
            <td style="padding: 1rem;"><span class="status-badge ${k.status}">${k.status.toUpperCase()}</span></td>
            <td style="padding: 1rem;">${new Date(k.createdAt).toLocaleDateString()}</td>
            <td style="padding: 1rem;">—</td>
            <td style="padding: 1rem; text-align: right; display: flex; gap: 0.5rem; justify-content: flex-end;">
                ${k.status === 'active' ? `<button class="view-snippets-btn" data-key="${k.key}" style="background: var(--surface-alt); padding: 0.25rem 0.75rem; border-radius: 4px; border: 1px solid var(--outline); cursor: pointer; font-size: 0.8rem; font-weight: 600; color: var(--on-surface);">Snippets</button>` : ''}
                ${k.status === 'active' ? `<button class="revoke-key-btn" data-idx="${i}" style="color: #ef4444; border: none; background: none; cursor: pointer; font-weight: 600;">Revoke</button>` : '<span style="color: var(--text-muted);">Revoked</span>'}
            </td>
        </tr>
    `).join('');

    apiKeyListContainer.querySelectorAll('.reveal-key-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const el = document.getElementById(`key-${btn.dataset.idx}`);
            if (el.textContent.includes('•')) { el.textContent = btn.dataset.keyval; btn.textContent = 'Hide'; }
            else { el.textContent = '••••••••••••••••'; btn.textContent = 'Reveal'; }
        });
    });
    apiKeyListContainer.querySelectorAll('.revoke-key-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!confirm('Revoke this key?')) return;
            const updated = [...userApiKeys];
            updated[Number(btn.dataset.idx)].status = 'revoked';
            await setDoc(doc(db, "users", auth.currentUser.uid), { apiKeys: updated }, { merge: true });
            renderApiKeyList();
        });
    });

    apiKeyListContainer.querySelectorAll('.view-snippets-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            openSnippetsModal(btn.dataset.key);
        });
    });
}

// ── Snippets Modal ──
function openSnippetsModal(apiKey) {
    const modal = document.getElementById('snippetsModal');
    if (!modal) return;

    // Store key globally for tab switching
    modal.dataset.activeKey = apiKey;

    updateSnippetsUI();
    modal.style.display = 'flex';
}

function updateSnippetsUI() {
    const modal = document.getElementById('snippetsModal');
    const apiKey = modal.dataset.activeKey;
    if (!apiKey) return;

    // Update Tabs UI
    modal.querySelectorAll('.os-tab').forEach(tab => {
        const isActive = tab.dataset.os === currentPlatform;
        tab.classList.toggle('active', isActive);
        tab.style.background = isActive ? 'var(--primary)' : 'transparent';
        tab.style.color = isActive ? 'white' : 'var(--on-surface-variant)';
    });

    // Update Snippets
    document.querySelectorAll('.snippet-code').forEach(code => {
        let text = code.getAttribute('data-raw');
        text = text.replace(/YOUR_API_KEY/g, apiKey);

        // Handle Line Continuations
        if (currentPlatform === 'windows') {
            text = text.replace(/ \\\n/g, ' `\n');
        } else {
            text = text.replace(/ `\n/g, ' \\\n');
        }

        code.textContent = text;
    });
}

// OS Tab Listeners
document.querySelectorAll('.os-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        currentPlatform = btn.dataset.os;
        localStorage.setItem('imgnodus_platform', currentPlatform);
        updateSnippetsUI();

        // Also update individual image snippets if modal is open
        const individualModal = document.getElementById('snippetsModal');
        if (individualModal.dataset.currentType === 'individual') {
            const url = individualModal.dataset.currentUrl;
            const name = individualModal.dataset.currentName;
            renderIndividualEmbedContent(individualModal, url, name);
        }
    });
});

document.getElementById('closeSnippetsBtn')?.addEventListener('click', () => {
    document.getElementById('snippetsModal').style.display = 'none';
});
document.getElementById('snippetsModal')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('snippetsModal')) e.target.style.display = 'none';
});

// ── Modal ──
const keyModal = document.getElementById('keyModal');
const keyLabelInput = document.getElementById('keyLabelInput');
const keyExpiryInput = document.getElementById('keyExpiryInput'); // Need to exist in HTML
const confirmKeyBtn = document.getElementById('confirmKeyBtn');

document.getElementById('openModalBtn')?.addEventListener('click', () => {
    // Check email verification restriction
    if (auth.currentUser.email && !auth.currentUser.emailVerified) {
        window.showToast("Please verify your email address to generate an API key. Check your inbox.");
        return;
    }

    keyModal.style.display = 'flex';
    keyLabelInput.value = '';
    if (keyExpiryInput) keyExpiryInput.value = '';
    keyLabelInput.focus();
});
document.getElementById('closeModalBtn')?.addEventListener('click', () => keyModal.style.display = 'none');
keyModal?.addEventListener('click', (e) => { if (e.target === keyModal) keyModal.style.display = 'none'; });

confirmKeyBtn?.addEventListener('click', async () => {
    const label = keyLabelInput.value.trim() || 'New Key';
    const expiryDays = keyExpiryInput ? parseInt(keyExpiryInput.value) : 0;
    const newKey = 'IR_KEY_' + (Math.random().toString(36).substr(2, 16) + Math.random().toString(36).substr(2, 16)).toUpperCase();

    let expiresAtTime = null;
    if (expiryDays > 0) {
        expiresAtTime = Date.now() + (expiryDays * 24 * 60 * 60 * 1000);
    }

    confirmKeyBtn.disabled = true;
    confirmKeyBtn.textContent = 'Generating...';
    try {
        const latestKeys = [...userApiKeys, { key: newKey, label, createdAt: Date.now(), status: 'active', expiresAt: expiresAtTime }];
        await setDoc(doc(db, "users", auth.currentUser.uid), { apiKeys: latestKeys }, { merge: true });
        keyModal.style.display = 'none';
        userApiKeys = latestKeys;
        renderApiKeyList();
        updateApiKeyPreview();
    } catch (e) {
        console.error(e);
        window.showToast('Failed: ' + e.message);
    } finally {
        confirmKeyBtn.disabled = false;
        confirmKeyBtn.textContent = 'Generate Key';
    }
});

// ── Profile Setup & Settings ──
document.getElementById('profileSetupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('setupName').value.trim();
    const dob = document.getElementById('setupDOB').value;
    const source = document.getElementById('setupSource').value;

    const btn = document.getElementById('saveProfileBtn');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${name}`;

    if (dob) {
        const birthDate = new Date(dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }

        if (age > 100) {
            window.showToast("Please enter correct DOB", "error");
            btn.disabled = false;
            btn.textContent = 'Save Profile';
            return;
        }
        if (age < 13) {
            window.showToast("Not allowed: Must be at least 13 years old.", "error");
            btn.disabled = false;
            btn.textContent = 'Save Profile';
            return;
        }
    }

    try {
        await setDoc(doc(db, "users", auth.currentUser.uid), {
            fullName: name,
            dob: dob,
            source: source,
            avatarUrl: avatarUrl,
            profileCompleted: true
        }, { merge: true });
        document.getElementById('profileSetupModal').style.display = 'none';
    } catch (err) {
        window.showToast("Error saving profile: " + err.message);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Save Profile';
    }
});

// ── Payment Success Handler ──
window.handleProUpgradeSuccess = async (paymentId) => {
    const user = auth.currentUser;
    if (!user) return;

    try {
        const expiryDate = new Date();
        expiryDate.setFullYear(expiryDate.getFullYear() + 1);

        await setDoc(doc(db, "users", user.uid), {
            tier: 'pro',
            proExpiry: expiryDate.toISOString(),
            storageLimit: 1099511627776, // 1TB (Unlimited for practical purposes)
            bandwidthLimit: 1099511627776,
            maxUploadSize: 104857600, // 100MB per file
            subscriptionPaymentId: paymentId,
            subscribedAt: new Date().toISOString()
        }, { merge: true });

        window.showToast("Congratulations! Your Pro subscription is now active.", "success");
    } catch (e) {
        console.error("Error upgrading user:", e);
        window.showToast("Subscription updated locally, but failed to sync: " + e.message, "error");
    }
};

document.getElementById('infraCompression')?.addEventListener('input', (e) => {
    document.getElementById('infraCompressionVal').textContent = e.target.value + '%';
});

document.getElementById('settingsInfraForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('saveInfraSettingsBtn');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
        await setDoc(doc(db, "users", auth.currentUser.uid), {
            infraAutoWebp: document.getElementById('infraAutoWebp').checked,
            infraCompression: parseInt(document.getElementById('infraCompression').value)
        }, { merge: true });

        setTimeout(() => {
            btn.textContent = 'Saved!';
            setTimeout(() => { btn.disabled = false; btn.textContent = orig; }, 2000);
        }, 500);
    } catch (err) {
        window.showToast("Error updating settings: " + err.message);
        btn.disabled = false;
        btn.textContent = orig;
    }
});

document.getElementById('settingsProfileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('settingsName').value.trim();
    const dob = document.getElementById('settingsDOB').value;

    const btn = document.getElementById('updateSettingsBtn');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Updating...';

    if (dob) {
        const birthDate = new Date(dob);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }

        if (age > 100) {
            window.showToast("Please enter correct DOB", "error");
            btn.disabled = false;
            btn.textContent = orig;
            return;
        }
        if (age < 13) {
            window.showToast("Not allowed: Must be at least 13 years old.", "error");
            btn.disabled = false;
            btn.textContent = orig;
            return;
        }
    }

    try {
        await setDoc(doc(db, "users", auth.currentUser.uid), {
            fullName: name,
            dob: dob
        }, { merge: true });
        setTimeout(() => {
            btn.textContent = 'Updated!';
            setTimeout(() => { btn.disabled = false; btn.textContent = orig; }, 2000);
        }, 500);
    } catch (err) {
        window.showToast("Error updating profile.");
        btn.disabled = false;
        btn.textContent = orig;
    }
});

document.getElementById('resetPasswordBtn')?.addEventListener('click', async () => {
    const user = auth.currentUser;
    if (!user || !user.email) {
        window.showToast("No email associated with this account.", "error");
        return;
    }

    const btn = document.getElementById('resetPasswordBtn');
    const orig = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Sending...';

    try {
        await sendPasswordResetEmail(auth, user.email);
        window.showToast("Password reset email sent to " + user.email, "success");
        setTimeout(() => {
            btn.textContent = 'Email Sent!';
            setTimeout(() => { btn.disabled = false; btn.textContent = orig; }, 3000);
        }, 500);
    } catch (err) {
        window.showToast("Error sending reset email: " + err.message, "error");
        btn.disabled = false;
        btn.textContent = orig;
    }
});

document.getElementById('changeAvatarBtn')?.addEventListener('click', async () => {
    const defaultSeed = document.getElementById('settingsName').value.trim() || 'User';
    const response = prompt("Enter a text seed for your new avatar (e.g. your nickname), or a direct image URL:", defaultSeed + Math.floor(Math.random() * 100));

    if (!response) return;

    let newUrl = response.trim();
    if (!newUrl.startsWith('http')) {
        newUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(newUrl)}`;
    }

    try {
        await setDoc(doc(db, "users", auth.currentUser.uid), {
            avatarUrl: newUrl
        }, { merge: true });
    } catch (e) {
        window.showToast("Failed to update avatar.");
    }
});

// ── Logout ──
document.getElementById('logoutBtn')?.addEventListener('click', () => {
    if (confirm("Are you sure you want to log out?")) {
        signOut(auth).then(() => window.location.href = 'index.html');
    }
});

// ── BYOS (Bring Your Own Storage) ──
function setupBYOSListeners() {
    const byosForm = document.getElementById('byosForm');
    const accessBox = document.getElementById('accessCommandBox');
    const emptyBox = document.getElementById('byosStatusEmpty');
    const gsutilCode = document.getElementById('gsutilCommand');
    const copyBtn = document.getElementById('copyGsutilBtn');

    if (!byosForm) return;

    if (currentUserData?.byosBucket) {
        // Pre-fill if already set
        document.getElementById('gcpProjectId').value = currentUserData.byosProjectId || '';
        document.getElementById('gcsBucketName').value = currentUserData.byosBucket || '';
        showCommand(currentUserData.byosBucket);
    }

    byosForm.onsubmit = async (e) => {
        e.preventDefault();
        const projectId = document.getElementById('gcpProjectId').value.trim();
        const bucketName = document.getElementById('gcsBucketName').value.trim();

        if (!projectId || !bucketName) return;

        const btn = byosForm.querySelector('button');
        btn.disabled = true;
        btn.textContent = 'Saving Configuration...';

        try {
            await setDoc(doc(db, "users", auth.currentUser.uid), {
                byosProjectId: projectId,
                byosBucket: bucketName,
                storageLimit: 107374182400, // 100GB extra
                bandwidthLimit: 1099511627776, // 1TB (effectively unlimited for marketing)
                tier: 'pro-byos'
            }, { merge: true });

            window.showToast("Bucket configured! Now grant access.", "success");
            showCommand(bucketName);
        } catch (err) {
            window.showToast("Failed to save: " + err.message);
        } finally {
            btn.disabled = false;
            btn.textContent = 'Connect My Bucket';
        }
    };

    function showCommand(bucket) {
        const cmd = `gsutil iam ch serviceAccount:imgnodus-sa@imgnodus-infra.iam.gserviceaccount.com:objectAdmin gs://${bucket}`;
        gsutilCode.textContent = cmd;
        accessBox.style.display = 'block';
        emptyBox.style.display = 'none';

        if (window.lucide) window.lucide.createIcons();
    }

    copyBtn.onclick = () => {
        navigator.clipboard.writeText(gsutilCode.textContent).then(() => {
            const orig = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i data-lucide="check" size="14"></i>';
            if (window.lucide) window.lucide.createIcons();
            setTimeout(() => {
                copyBtn.innerHTML = orig;
                if (window.lucide) window.lucide.createIcons();
            }, 2000);
        });
    };
}


// ── Crypto Payments (NOWPayments) ──
const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? `${window.location.protocol}//${window.location.hostname}:${window.location.port || '8080'}`
    : 'https://imgnodus-api-411853553644.us-central1.run.app';

async function startCryptoPayment() {
    const buyCryptoBtn = document.getElementById('buyCryptoBtn');
    const cryptoPaymentUI = document.getElementById('cryptoPaymentUI');
    const cryptoInvoiceLink = document.getElementById('cryptoInvoiceLink');
    const cryptoStatusText = document.getElementById('cryptoStatusText');

    if (!auth.currentUser) return;

    buyCryptoBtn.disabled = true;
    buyCryptoBtn.innerHTML = '<i class="payment-spinner"></i> Initializing Secure Gateway...';

    try {
        const response = await fetch(`${API_BASE_URL}/v1/payment/create-crypto-invoice`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                uid: auth.currentUser.uid,
                email: auth.currentUser.email,
                amount: 999
            })
        });

        const data = await response.json();
        if (data.invoice_url) {
            cryptoInvoiceLink.href = data.invoice_url;
            cryptoPaymentUI.style.display = 'block';
            buyCryptoBtn.style.display = 'none';

            // Open in new tab
            window.open(data.invoice_url, '_blank');

            // Start polling
            pollCryptoStatus(data.id || data.invoice_id);
            window.showToast("Invoice created! Follow the link to pay.", "success");
        } else {
            throw new Error(data.error || 'Failed to create invoice');
        }
    } catch (err) {
        console.error('Crypto error:', err);
        window.showToast('Crypto payment failed: ' + err.message);
        buyCryptoBtn.disabled = false;
        buyCryptoBtn.innerHTML = '<i data-lucide="bitcoin"></i> Pay with Crypto (BTC, ETH, USDT)';
        if (window.lucide) window.lucide.createIcons();
    }
}

let cryptoPollInterval = null;
async function pollCryptoStatus(invoiceId) {
    if (cryptoPollInterval) clearInterval(cryptoPollInterval);

    const statusText = document.getElementById('cryptoStatusText');

    cryptoPollInterval = setInterval(async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/v1/payment/check-crypto-status/${invoiceId}?uid=${auth.currentUser.uid}`);
            const data = await response.json();

            if (data.status === 'finished') {
                clearInterval(cryptoPollInterval);
                statusText.textContent = 'Payment Success! Upgrading...';
                statusText.parentElement.style.borderColor = '#22c55e';
                statusText.style.color = '#22c55e';

                window.showToast("Payment Confirmed! Your account is being upgraded.", "success");

                // Refresh dashboard after a short delay
                setTimeout(() => {
                    window.location.reload();
                }, 3000);
            } else if (data.status === 'failed' || data.status === 'expired') {
                clearInterval(cryptoPollInterval);
                statusText.textContent = 'Payment ' + data.status.toUpperCase();
                statusText.parentElement.style.borderColor = '#ef4444';
                statusText.style.color = '#ef4444';
                window.showToast("Payment " + data.status, "error");
            } else if (data.status === 'partially_paid') {
                statusText.textContent = 'Partially Paid. Waiting for balance...';
            }
        } catch (err) {
            console.error('Polling error:', err);
        }
    }, 10000); // Poll every 10 seconds
}

// Initial Listener Attachment
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('buyCryptoBtn')?.addEventListener('click', startCryptoPayment);
});

// Since dashboard.js is an ES module, we should also manually attach it if DOM was ready
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    document.getElementById('buyCryptoBtn')?.addEventListener('click', startCryptoPayment);
}
