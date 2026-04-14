document.addEventListener('DOMContentLoaded', () => {
    // Theme Management
    const initTheme = () => {
        const savedTheme = localStorage.getItem('theme');
        // If no saved theme, default to 'light' (Razorpay style) 
        // regardless of system preference (user requirement)
        const themeToApply = savedTheme || 'light';
        document.documentElement.setAttribute('data-theme', themeToApply);
        updateThemeIcons(themeToApply);
    };

    window.toggleTheme = () => {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcons(newTheme);
    };

    const updateThemeIcons = (theme) => {
        const icons = document.querySelectorAll('.theme-toggle-icon');
        icons.forEach(icon => {
            if (icon.tagName.toLowerCase() === 'i') {
                icon.setAttribute('data-lucide', theme === 'dark' ? 'sun' : 'moon');
            }
        });
        if (window.lucide) window.lucide.createIcons();
    };

    initTheme();

    // AI Widget logic is now handled in ai-assistant.js

    // Mobile Menu Toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');
// ... rest of the file ...
    const mobileOverlay = document.getElementById('mobileOverlay');

    if (mobileMenuBtn && navLinks) {
        const toggleMenu = (open) => {
            navLinks.classList.toggle('active', open);
            mobileOverlay?.classList.toggle('active', open);
            document.body.style.overflow = open ? 'hidden' : '';
        };

        mobileMenuBtn.addEventListener('click', () => toggleMenu(true));

        const closeMenuBtn = document.getElementById('closeMenuBtn');
        if (closeMenuBtn) {
            closeMenuBtn.addEventListener('click', () => toggleMenu(false));
        }

        if (mobileOverlay) {
            mobileOverlay.addEventListener('click', () => toggleMenu(false));
        }

        // Handle escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navLinks.classList.contains('active')) {
                toggleMenu(false);
            }
        });
    }

    // Navbar scroll effect
    const navbar = document.querySelector('.lp-navbar');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 20) {
            navbar?.classList.add('scrolled');
        } else {
            navbar?.classList.remove('scrolled');
        }
    });

    // FAQ Tab Logic (Razorpay Style)
    const faqNavItems = document.querySelectorAll('.faq-nav-item');
    const faqCardTitle = document.getElementById('faqCardTitle');
    const faqCardBody = document.getElementById('faqCardBody');
    const faqAnswerCard = document.getElementById('faqAnswerCard');

    const faqData = [
        {
            title: "What exactly is ImgNodus?",
            answer: "ImgNodus is a developer-first image infrastructure. We provide a complete suite of tools to handle the entire lifecycle of your images—from high-performance uploads and AI-powered optimizations like Auto-WebP conversion/compression to secure, lightning-fast global delivery via our multi-CDN edge network."
        },
        {
            title: "How does real-time optimization work?",
            answer: "When an image is requested, our edge nodes process it on-the-fly based on your URL parameters. We can resize, crop, and convert formats (like JPG to WebP/AVIF) in milliseconds, caching the result at the edge for subsequent users. This means zero cold-starts and maximum performance."
        },
        {
            title: "Is it secure enough for internal assets?",
            answer: "Yes. ImgNodus is built for enterprise security. We support signed URLs with expiration, IP-based access control, and origin protection. Our storage infrastructure is SOC2 Type II compliant, ensuring your private assets stay private."
        },
        {
            title: "Can I use ImgNodus with my existing S3?",
            answer: "Absolutely. You can connect your existing AWS S3, Google Cloud Storage, or Azure Blob storage to ImgNodus in seconds. We act as a high-performance proxy and optimization layer on top of your current storage provider."
        },
        {
            title: "What if I exceed my plan's bandwidth?",
            answer: "We believe in transparent scaling. On the Free plan, we'll notify you when you reach 90% capacity. On paid plans, we offer flexible pay-as-you-go top-ups so your service is never interrupted, and you only pay for what you actually use."
        }
    ];

    if (faqNavItems.length > 0 && faqCardTitle && faqCardBody) {
        faqNavItems.forEach((btn, index) => {
            btn.addEventListener('click', () => {
                // Remove active class from all
                faqNavItems.forEach(item => item.classList.remove('active'));
                
                // Add active class to clicked
                btn.classList.add('active');

                // Update content with animation
                faqAnswerCard.style.animation = 'none';
                void faqAnswerCard.offsetWidth; // Trigger reflow
                faqAnswerCard.style.animation = 'fadeIn 0.4s ease-out';

                faqCardTitle.textContent = faqData[index].title;
                faqCardBody.textContent = faqData[index].answer;
            });
        });
    }

    // Mobile specific: If screen is small, move the card after the active question
    // (Optional: for simplicity in this demo, the CSS already handles standard stacking)
});
