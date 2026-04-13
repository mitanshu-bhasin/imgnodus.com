import { auth, db } from '../js/firebase-config.js';
import { 
    onAuthStateChanged, signOut, GoogleAuthProvider, signInWithPopup 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    collection, doc, getDocs, updateDoc, deleteDoc, 
    query, where, orderBy, onSnapshot, limit,
    getDoc, setDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const ADMIN_EMAIL = 'mfskufgu@gmail.com';
const provider = new GoogleAuthProvider();

// ── State ──
let allUsers = [];
let editingUid = null;

// ── Auth Logic ──
onAuthStateChanged(auth, (user) => {
    if (user) {
        if (user.email === ADMIN_EMAIL) {
            setupAdminDashboard(user);
        } else {
            alert("Unauthorized: Access restricted to authorized personnel.");
            signOut(auth).then(() => { window.location.href = '../index.html'; });
        }
    } else {
        showLoginShield();
    }
});

function showLoginShield() {
    document.getElementById('adminAuthShield').style.display = 'flex';
    document.getElementById('adminDashboard').style.display = 'none';
}

document.getElementById('adminLoginBtn').addEventListener('click', () => {
    signInWithPopup(auth, provider).catch(err => alert("Login failed: " + err.message));
});

document.getElementById('adminLogoutBtn').addEventListener('click', () => {
    signOut(auth);
});

// ── Dashboard Initialization ──
function setupAdminDashboard(user) {
    document.getElementById('adminAuthShield').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'flex';
    document.getElementById('adminName').textContent = user.displayName || 'Administrator';
    if (user.photoURL) document.getElementById('adminAvatar').src = user.photoURL;

    initRealtimeStats();
    loadUsers();
    loadReports();
    loadContacts();
    setupTabSwitching();
    
    // Add Search/Filter Listeners
    document.getElementById('globalSearch').addEventListener('input', renderUserTables);
    document.getElementById('filterTier').addEventListener('change', renderUserTables);

    if (window.lucide) window.lucide.createIcons();
}

// ── Tab Switching ──
function setupTabSwitching() {
    document.querySelectorAll('.admin-sidebar .nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const tab = item.getAttribute('data-tab');
            
            // UI Update
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
            document.getElementById(`tab-${tab}`).classList.add('active');
            
            // Close sidebar on mobile after navigating
            document.querySelector('.admin-sidebar').classList.remove('open');
        });
    });

    // Mobile menu toggle
    const menuBtn = document.getElementById('mobileMenuBtn');
    if (menuBtn) {
        menuBtn.addEventListener('click', () => {
            document.querySelector('.admin-sidebar').classList.toggle('open');
        });
    }
}

// ── Data Fetching ──
function initRealtimeStats() {
    onSnapshot(collection(db, "users"), (snapshot) => {
        const users = snapshot.docs.map(d => d.data());
        document.getElementById('statTotalUsers').textContent = users.length;
        document.getElementById('statFlaggedUsers').textContent = users.filter(u => u.accountStatus === 'suspended' || (u.safetyScore < 90)).length;
        
        let totalBW = 0;
        users.forEach(u => totalBW += (u.bandwidthUsed || 0));
        document.getElementById('statTotalBandwidth').textContent = (totalBW / (1024 * 1024)).toFixed(1);
    });

    onSnapshot(collection(db, "abuse_reports"), (snapshot) => {
        document.getElementById('statPendingReports').textContent = snapshot.docs.filter(d => d.data().status === 'pending').length;
    });
}

async function loadUsers() {
    try {
        const snap = await getDocs(collection(db, "users"));
        allUsers = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        // Sort manually by createdAt to prevent missing index failures
        allUsers.sort((a, b) => {
            const timeA = a.createdAt ? (a.createdAt.toMillis ? a.createdAt.toMillis() : new Date(a.createdAt).getTime()) : 0;
            const timeB = b.createdAt ? (b.createdAt.toMillis ? b.createdAt.toMillis() : new Date(b.createdAt).getTime()) : 0;
            return timeB - timeA;
        });
        renderUserTables();
    } catch(err) {
        console.error("Error loading users:", err);
    }
}

function renderUserTables() {
    const recentTable = document.getElementById('recentUserTable');
    const fullTable = document.getElementById('fullUserTable');
    const searchQuery = document.getElementById('globalSearch').value.toLowerCase();
    const tierFilter = document.getElementById('filterTier').value;
    
    recentTable.innerHTML = '';
    fullTable.innerHTML = '';

    const filteredUsers = allUsers.filter(user => {
        const matchesSearch = user.email?.toLowerCase().includes(searchQuery) || user.id.toLowerCase().includes(searchQuery);
        const matchesTier = tierFilter === 'all' || user.tier === tierFilter;
        return matchesSearch && matchesTier;
    });

    filteredUsers.forEach((user, index) => {
        const rowHTML = `
            <tr>
                <td>
                    <div class="user-cell">
                        <div class="user-avatar" style="background: ${getStatusColor(user.accountStatus)}">
                            ${(user.email || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <div style="font-weight: 600; font-size: 0.85rem;">${user.email}</div>
                            <div style="font-size: 0.7rem; color: var(--admin-text-dim);">ID: ${user.id.substring(0,8)}...</div>
                        </div>
                    </div>
                </td>
                <td><span class="status-badge" style="background: ${getStatusBg(user.accountStatus)}; color: ${getStatusColor(user.accountStatus)}">${user.accountStatus || 'active'}</span></td>
                <td><span style="text-transform: capitalize;">${user.tier || 'free'}</span></td>
                <td>
                    <div style="font-weight: 700; color: ${getScoreColor(user.safetyScore)}">${user.safetyScore || 100}</div>
                </td>
                <td style="font-size: 0.8rem; color: var(--admin-text-dim);">${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</td>
                <td>
                    <button class="btn btn-sm action-edit" data-uid="${user.id}">Manage</button>
                </td>
            </tr>
        `;

        if (index < 5) recentTable.innerHTML += rowHTML;

        // Detailed row for Full Table
        const fullRow = `
            <tr>
                <td>
                    <div style="font-weight:600;">${user.email}</div>
                    <div style="font-size:0.75rem; color:var(--admin-text-dim);">${user.id}</div>
                </td>
                <td><span style="font-weight:700;">${(user.tier || 'free').toUpperCase()}</span></td>
                <td>
                    <div style="font-size:0.85rem;">S: ${(user.storageUsed / (1024*1024)).toFixed(1)} / ${(user.storageLimit / (1024*1024*1024)).toFixed(1)} GB</div>
                    <div style="font-size:0.85rem;">B: ${(user.bandwidthUsed / (1024*1024)).toFixed(1)} / ${(user.bandwidthLimit / (1024*1024*1024)).toFixed(1)} GB</div>
                </td>
                <td><div style="font-weight: bold; color: ${getScoreColor(user.safetyScore)}">${user.safetyScore || 100}%</div></td>
                <td><span class="status-badge" style="background: ${getStatusBg(user.accountStatus)}; color: ${getStatusColor(user.accountStatus)}">${user.accountStatus || 'active'}</span></td>
                <td>
                    <button class="btn btn-sm btn-primary action-edit" data-uid="${user.id}">Control</button>
                </td>
            </tr>
        `;
        fullTable.innerHTML += fullRow;
    });

    // Attach listeners
    document.querySelectorAll('.action-edit').forEach(btn => {
        btn.onclick = () => openEditModal(btn.getAttribute('data-uid'));
    });
}

// ── Modals ──
function openEditModal(uid) {
    const user = allUsers.find(u => u.id === uid);
    if (!user) return;

    editingUid = uid;
    document.getElementById('modalUid').textContent = uid;
    document.getElementById('modalEmail').textContent = user.email;
    document.getElementById('editTier').value = user.tier || 'free';
    document.getElementById('editStatus').value = user.accountStatus || 'active';
    document.getElementById('editStorage').value = (user.storageLimit / (1024 * 1024 * 1024)).toFixed(2);
    document.getElementById('editBandwidth').value = (user.bandwidthLimit / (1024 * 1024 * 1024)).toFixed(0);
    document.getElementById('editScore').value = user.safetyScore || 100;
    document.getElementById('scoreVal').textContent = user.safetyScore || 100;

    document.getElementById('editUserModal').style.display = 'flex';
}

window.closeModal = (id) => {
    document.getElementById(id).style.display = 'none';
};

document.getElementById('editScore').oninput = (e) => {
    document.getElementById('scoreVal').textContent = e.target.value;
};

document.getElementById('editUserForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!editingUid) return;

    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Saving...';

    try {
        const updates = {
            tier: document.getElementById('editTier').value,
            accountStatus: document.getElementById('editStatus').value,
            storageLimit: parseFloat(document.getElementById('editStorage').value) * 1024 * 1024 * 1024,
            bandwidthLimit: parseFloat(document.getElementById('editBandwidth').value) * 1024 * 1024 * 1024,
            safetyScore: parseInt(document.getElementById('editScore').value)
        };

        // If tier is updated, maybe update legacy limits if user didn't change them? 
        // For now, respect the explicit inputs.

        await updateDoc(doc(db, "users", editingUid), updates);
        alert("User updated successfully!");
        closeModal('editUserModal');
        loadUsers();
    } catch (err) {
        alert("Update failed: " + err.message);
    } finally {
        btn.disabled = false;
        btn.textContent = 'Save Changes';
    }
};

document.getElementById('deleteUserBtn').onclick = async () => {
    if (!editingUid) return;
    if (!confirm("Are you absolutely sure? This will delete the user's entire account record. This cannot be undone.")) return;

    try {
        await deleteDoc(doc(db, "users", editingUid));
        alert("User deleted from record.");
        closeModal('editUserModal');
        loadUsers();
    } catch (err) {
        alert("Delete failed: " + err.message);
    }
};

// ── Reports & Contacts ──
async function loadReports() {
    const q = query(collection(db, "abuse_reports"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    const container = document.getElementById('reportsList');
    container.innerHTML = '';

    snap.docs.forEach(d => {
        const r = d.data();
        const reportId = d.id;
        const card = document.createElement('div');
        card.className = 'stat-card-glass';
        card.style.flexDirection = 'column';
        card.style.position = 'relative';
        card.innerHTML = `
            <div style="display:flex; justify-content:space-between; width:100%; margin-bottom:1rem;">
                <span class="status-badge" style="background:${r.status === 'pending' ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)'}; color:${r.status === 'pending' ? '#ef4444' : '#10b981'}">${r.status.toUpperCase()}</span>
                <span style="font-size:0.75rem; color:var(--admin-text-dim)">${r.createdAt?.toDate().toLocaleDateString() || 'Recently'}</span>
            </div>
            <h4 style="margin-bottom:0.5rem;">${r.subject}</h4>
            <p style="font-size:0.85rem; color:var(--admin-text-dim); margin-bottom:1rem; min-height: 4.5rem;">${r.message}</p>
            <div style="background:rgba(0,0,0,0.2); padding:0.75rem; border-radius:8px; font-size:0.8rem; word-break:break-all; margin-bottom: 1.5rem;">
                Target: <a href="${r.reportedLink}" target="_blank" style="color:var(--admin-primary); text-decoration: none;">${r.reportedLink}</a>
            </div>
            <div style="display: flex; gap: 0.5rem; width: 100%;">
                <button class="btn btn-sm btn-primary action-resolve" data-rid="${reportId}" style="flex: 1; justify-content: center;" ${r.status !== 'pending' ? 'disabled' : ''}>${r.status === 'pending' ? 'Resolve' : 'Resolved'}</button>
                <button class="btn btn-sm btn-danger-outline action-penalize" data-link="${r.reportedLink}" style="flex: 1; justify-content: center; border-color: #ef4444; color: #ef4444;">Actions</button>
            </div>
            <div style="margin-top:1rem; font-size:0.75rem; color: var(--admin-text-dim);">Reporter: ${r.contactEmail}</div>
        `;
        container.appendChild(card);
    });

    // Attach Report Listeners
    document.querySelectorAll('.action-resolve').forEach(btn => {
        btn.onclick = async () => {
            const rid = btn.getAttribute('data-rid');
            if (confirm("Mark this report as resolved?")) {
                await updateDoc(doc(db, "abuse_reports", rid), { status: 'resolved' });
                loadReports();
            }
        };
    });

    document.querySelectorAll('.action-penalize').forEach(btn => {
        btn.onclick = async () => {
            const link = btn.getAttribute('data-link');
            // Try to find uploader via Search
            document.getElementById('globalSearch').value = link;
            renderUserTables();
            document.querySelector('[data-tab="users"]').click();
            alert("Searching for uploader identifying with: " + link);
        };
    });
}

async function loadContacts() {
    // Note: We'll implement the saving part in contact.html next.
    try {
        const q = query(collection(db, "contacts"), orderBy("timestamp", "desc"));
        const snap = await getDocs(q);
        const table = document.getElementById('contactTable');
        table.innerHTML = '';

        snap.docs.forEach(doc => {
            const c = doc.data();
            table.innerHTML += `
                <tr>
                    <td>
                        <div style="font-weight:600;">${c.firstName} ${c.lastName}</div>
                        <div style="font-size:0.75rem; color:var(--admin-text-dim);">${c.email}</div>
                    </td>
                    <td>${c.message.substring(0, 40)}${c.message.length > 40 ? '...' : ''}</td>
                    <td>${c.timestamp?.toDate().toLocaleDateString() || 'Recently'}</td>
                    <td><span class="status-badge" style="background:rgba(16,185,129,0.1); color:#10b981">NEW</span></td>
                    <td><button class="btn btn-sm" onclick="alert('${c.message.replace(/'/g, "\\'")}')">View</button></td>
                </tr>
            `;
        });
    } catch(e) { console.log("Contacts collection might be empty."); }
}

// ── Helpers ──
function getStatusColor(s) { return s === 'active' ? '#10b981' : '#ef4444'; }
function getStatusBg(s) { return s === 'active' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)'; }
function getScoreColor(s) { return s >= 90 ? '#10b981' : (s >= 80 ? '#f59e0b' : '#ef4444'); }
