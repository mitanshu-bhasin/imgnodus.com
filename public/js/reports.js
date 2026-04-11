import { db } from './firebase-config.js';
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

document.getElementById('abuseForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submitBtn');
    const origHTML = submitBtn.innerHTML;
    
    // Get values
    const reportedLink = document.getElementById('reportedLink').value.trim();
    const subject = document.getElementById('reportSubject').value;
    const category = document.getElementById('reportCategory').value.trim();
    const message = document.getElementById('message').value.trim();
    const isAnonymous = document.getElementById('anonymousChoice').checked;
    const contactEmail = document.getElementById('contactEmail').value.trim();

    // Basic Validation
    if (!reportedLink || !subject || !category || !message) {
        window.showToast("Please fill in all required fields.");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i data-lucide="loader" class="spin"></i> Submitting...';
    if (window.lucide) window.lucide.createIcons();

    try {
        const reportData = {
            reportedLink,
            subject,
            category,
            message,
            isAnonymous,
            contactEmail: isAnonymous ? 'Anonymous' : contactEmail,
            status: 'pending',
            createdAt: serverTimestamp()
        };

        const docRef = await addDoc(collection(db, "abuse_reports"), reportData);
        
        window.showToast("Report submitted successfully! Case ID: " + docRef.id.substring(0, 8), "success");
        
        // Reset form
        document.getElementById('abuseForm').reset();
        if (isAnonymous) {
            document.getElementById('contactFields').style.opacity = '1';
            document.getElementById('contactFields').style.pointerEvents = 'all';
        }
    } catch (err) {
        console.error("Report submission failed:", err);
        window.showToast("Submission failed: " + err.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHTML;
        if (window.lucide) window.lucide.createIcons();
    }
});
