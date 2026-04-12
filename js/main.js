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

    // Ask IR (AI Widget) Logic
    const askIrBtn = document.getElementById('askIrBtn');
    const askIrPanel = document.getElementById('askIrPanel');
    const closeAskIr = document.getElementById('closeAskIr');

    if (askIrBtn && askIrPanel) {
        askIrBtn.addEventListener('click', () => {
            askIrPanel.classList.toggle('active');
        });

        if (closeAskIr) {
            closeAskIr.addEventListener('click', () => {
                askIrPanel.classList.remove('active');
            });
        }
    }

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

    // FAQ Accordion
    const faqItems = document.querySelectorAll('.lp-faq-item');
    faqItems.forEach(item => {
        const question = item.querySelector('.lp-faq-question');
        question.addEventListener('click', () => {
            const isActive = item.classList.contains('active');
            
            // Close all other items
            faqItems.forEach(i => i.classList.remove('active'));
            
            // Toggle current item
            if (!isActive) {
                item.classList.add('active');
            }
        });
    });
});
