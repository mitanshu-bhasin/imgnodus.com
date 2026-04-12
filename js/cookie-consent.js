(function() {
    // 1. Inject CSS if not present
    if (!document.getElementById('cookie-consent-css')) {
        const link = document.createElement('link');
        link.id = 'cookie-consent-css';
        link.rel = 'stylesheet';
        link.href = '/css/cookie-consent.css';
        document.head.appendChild(link);
    }

    // 2. Build DOM structures
    const consentHTML = `
        <div id="cc-banner">
            <div class="cc-header">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--primary)"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
                <span>We value your privacy</span>
            </div>
            <div class="cc-text">
                We use cookies to enhance your browsing experience, serve personalized ads or content, and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.
            </div>
            <div class="cc-actions">
                <button class="cc-btn cc-btn-secondary" id="cc-manage-btn">Manage Settings</button>
                <button class="cc-btn cc-btn-primary" id="cc-accept-btn">Accept All</button>
            </div>
        </div>

        <div id="cc-modal-overlay">
            <div id="cc-modal">
                <div class="cc-modal-header">
                    <h3>Cookie Preferences</h3>
                    <button class="cc-modal-close" id="cc-close-modal">&times;</button>
                </div>
                
                <div class="cc-toggle-group">
                    <div class="cc-toggle-info">
                        <strong>Essential Cookies</strong>
                        <p>These cookies are necessary for the website to function properly and cannot be switched off.</p>
                    </div>
                    <label class="cc-switch">
                        <input type="checkbox" checked disabled>
                        <span class="cc-slider"></span>
                    </label>
                </div>

                <div class="cc-toggle-group">
                    <div class="cc-toggle-info">
                        <strong>Analytics & Monitoring</strong>
                        <p>Used to collect data on how visitors interact with our site, including Google Analytics.</p>
                    </div>
                    <label class="cc-switch">
                        <input type="checkbox" id="cc-analytics-toggle" checked>
                        <span class="cc-slider"></span>
                    </label>
                </div>

                <div class="cc-actions">
                    <button class="cc-btn cc-btn-primary" id="cc-save-btn" style="width: 100%;">Save Preferences</button>
                </div>
            </div>
        </div>

        <button id="cc-floating-btn" title="Cookie Preferences" style="display: none;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
        </button>
    `;

    // Wait for DOM to be ready
    document.addEventListener('DOMContentLoaded', () => {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = consentHTML;
        document.body.appendChild(wrapper);

        const banner = document.getElementById('cc-banner');
        const modalOverlay = document.getElementById('cc-modal-overlay');
        
        const acceptBtn = document.getElementById('cc-accept-btn');
        const manageBtn = document.getElementById('cc-manage-btn');
        const saveBtn = document.getElementById('cc-save-btn');
        const closeModalBtn = document.getElementById('cc-close-modal');
        const analyticsToggle = document.getElementById('cc-analytics-toggle');
        const floatingBtn = document.getElementById('cc-floating-btn');

        function hideBanner() {
            banner.classList.remove('cc-visible');
        }

        function showBanner() {
            // Need a slight timeout for CSS transition to trigger after append
            setTimeout(() => {
                banner.classList.add('cc-visible');
            }, 100);
        }

        function handleConsentChange(essential, analytics) {
            localStorage.setItem('cc_essential', essential);
            localStorage.setItem('cc_analytics', analytics);
            hideBanner();
            modalOverlay.classList.remove('cc-visible');
            floatingBtn.style.display = 'flex';
            
            // Check & load analytics if applicable
            checkAndLoadAnalytics();
        }

        // Check if user has already made a choice
        if (!localStorage.getItem('cc_essential')) {
            showBanner();
        } else {
            floatingBtn.style.display = 'flex';
            checkAndLoadAnalytics();
        }

        // Events
        acceptBtn.addEventListener('click', () => {
            analyticsToggle.checked = true;
            handleConsentChange(true, true);
        });

        manageBtn.addEventListener('click', () => {
            // Pre-fill toggle based on past choice if exists
            const storedAnalytics = localStorage.getItem('cc_analytics');
            if (storedAnalytics !== null) {
                analyticsToggle.checked = storedAnalytics === 'true';
            }
            modalOverlay.classList.add('cc-visible');
        });

        saveBtn.addEventListener('click', () => {
            handleConsentChange(true, analyticsToggle.checked);
        });

        closeModalBtn.addEventListener('click', () => {
            modalOverlay.classList.remove('cc-visible');
        });

        floatingBtn.addEventListener('click', () => {
            const storedAnalytics = localStorage.getItem('cc_analytics');
            if (storedAnalytics !== null) {
                analyticsToggle.checked = storedAnalytics === 'true';
            }
            modalOverlay.classList.add('cc-visible');
        });
    });

    // Public method
    window.checkAndLoadAnalytics = function() {
        const analyticsConsent = localStorage.getItem('cc_analytics') === 'true';
        
        // Also load analytics if user is logged in (as requested context: "Google monitoring login ke bad use hongi pr")
        // We'll trust checking localStorage auth tokens or firebase auth state in other files, 
        // but here we expose the permission state.
        
        // Let's pretend we have a condition: 
        const isUserLoggedIn = !!localStorage.getItem('user_token') || !!window.currentUserData; 

        if (analyticsConsent || isUserLoggedIn) {
            // Here is where gtag() or other monitoring would be initialized.
            if (!window.analyticsInitialized) {
                console.log("[ImgNodus] Analytics Enabled (Consent Given or User Logged In)");
                /* Example Injection: 
                const script = document.createElement('script');
                script.src = 'https://www.googletagmanager.com/gtag/js?id=G-XXXXXX';
                script.async = true;
                document.head.appendChild(script);
                */
                window.analyticsInitialized = true;
            }
        } else {
            console.log("[ImgNodus] Analytics Disabled (No Consent)");
        }
    };

})();
