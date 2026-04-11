const fs = require('fs');

// Fix CSS
let css = fs.readFileSync('css/index.css', 'utf-8');
if (!css.includes('.nav-dropdown')) {
    // Nav CSS has been wiped in my previous botch. We add it back before .mega-column
    const navCss = `
/* ==================== Navigation ==================== */
.navbar { position: fixed; top: 0; width: 100%; height: 72px; z-index: 1000; transition: var(--transition); background: transparent; border-bottom: 1px solid transparent; }
.navbar.scrolled { background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(12px); border-bottom: 1px solid var(--outline-variant); box-shadow: var(--shadow-sm); }
.nav-container { display: flex; justify-content: space-between; align-items: center; height: 100%; }
.nav-links { display: flex; align-items: center; gap: 2rem; height: 100%; }
.nav-item { font-size: 0.95rem; font-weight: 500; color: var(--on-surface-variant); text-decoration: none; transition: var(--transition); display: flex; align-items: center; gap: 0.5rem; height: 100%; }
.nav-item:hover { color: var(--primary); }
.nav-dropdown { position: relative; height: 100%; display: flex; align-items: center; }
.has-mega-menu { position: static !important; }
.has-mega-menu::after { content: ''; position: absolute; width: 100%; height: 20px; top: 100%; left: 0; }
.mega-menu { position: absolute; top: 72px; left: 0; right: 0; background: var(--surface); border-bottom: 1px solid var(--outline-variant); box-shadow: var(--shadow-lg); padding: 2rem 0; display: none; z-index: 4999; opacity: 0; transform: translateY(-4px); transition: opacity 0.2s ease, transform 0.2s ease; }
.has-mega-menu:hover .mega-menu { display: block; opacity: 1; transform: translateY(0); }
.mega-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; }

/* Language Selector */
.lang-selector { position: relative; display: flex; align-items: center; height: 100%; }
.lang-menu { position: absolute; top: 72px; right: 0; background: #fff; border: 1px solid var(--outline-variant); box-shadow: var(--shadow-md); border-radius: 8px; padding: 0.5rem; display: none; flex-direction: column; min-width: 140px; z-index: 1000; }
.lang-selector:hover .lang-menu { display: flex; }
.lang-menu a { padding: 0.75rem 1rem; color: var(--on-surface); text-decoration: none; font-size: 0.9rem; font-weight: 500; border-radius: 4px; transition: var(--transition); }
.lang-menu a:hover { background: var(--surface-dim); color: var(--primary); }

.mobile-menu-btn { display: none; background: none; border: none; color: var(--on-surface); cursor: pointer; padding: 0.5rem; }
`;
    // Insert before mega-column
    css = css.replace('.mega-column h4 {', navCss + '\n.mega-column h4 {');
    fs.writeFileSync('css/index.css', css);
}

// Fix HTML Base files with Meta tags and Lang selector + Nav Logic
const htmlFiles = fs.readdirSync('.').filter(f => f.endsWith('.html'));
for (let f of htmlFiles) {
    let ht = fs.readFileSync(f, 'utf-8');
    
    // Add meta SEO keywords
    if (!ht.includes('name="keywords"')) {
        ht = ht.replace('</head>', '    <meta name="keywords" content="image infrastructure, CDN, WebP conversion, AI image optimization, image hosting, developer image API, React image component, real-time image scaling, secure image delivery, ImgNodus">\n</head>');
    }
    
    // Add globe language icon if not present
    if (!ht.includes('lang-selector')) {
        ht = ht.replace('</div>\n                <a href="docs.html" class="nav-item">Developers</a>', `</div>
                <div class="lang-selector">
                    <button class="nav-item btn" style="padding: 0; background:transparent; border:none;" aria-label="Select Language"><i data-lucide="globe" size="20"></i></button>
                    <div class="lang-menu">
                        <a href="/en/index.html">🇺🇸 English (US)</a>
                        <a href="/hn/index.html">🇮🇳 Hindi</a>
                        <a href="/gm/index.html">🇩🇪 German</a>
                        <a href="/jn/index.html">🇯🇵 Japanese</a>
                    </div>
                </div>
                <a href="docs.html" class="nav-item">Developers</a>`);
                
        // Add mobile hamburger button BEFORE closing nav-links Wait, no, AFTER closing nav-links, INSIDE nav-container
        ht = ht.replace('</nav>', `<button class="mobile-menu-btn" id="mobileMenuBtn" style="position:absolute; right: 2rem; top: 1.5rem;"><i data-lucide="menu" size="24"></i></button>
        </div>
    </nav>`);
    }

    // Add Mobile Menu script logic to end of body
    if (!ht.includes('mobileMenuBtn')) {
        ht = ht.replace('</body>', `
    <script>
        const mobBtn = document.getElementById('mobileMenuBtn');
        const navLks = document.querySelector('.nav-links');
        if(mobBtn && navLks) {
            mobBtn.addEventListener('click', () => {
                navLks.classList.toggle('active');
            });
        }
    </script>
</body>`);
    }

    fs.writeFileSync(f, ht);
}
console.log("Assets and SEO updated in root.");
