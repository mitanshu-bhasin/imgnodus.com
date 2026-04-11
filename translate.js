const fs = require('fs');
const path = require('path');

const files = [
    'index.html', 'privacy.html', 'terms.html', 'contact.html',
    'founders.html', 'help.html', 'login.html', 'signup.html', 
    'dashboard.html', 'docs.html', 'reset.html'
];
const langs = ['en', 'hn', 'gm', 'jn'];

for (const lang of langs) {
    if (!fs.existsSync(lang)) fs.mkdirSync(lang);
}

// Translations mapping
const translations = {
    hn: {
        'Here\'s what\'s happening with your infrastructure today.': 'आज आपके इंफ्रास्ट्रक्चर में क्या हो रहा है।',

        'All Folders': 'सभी फोल्डर',

        'Upload Image': 'छवि अपलोड करें',

        'Bandwidth Used': 'उपयोग किया गया बैंडविड्थ',

        'Storage Used': 'उपयोग किया गया स्टोरेज',

        'Here\'s what\'s happening with your infrastructure today.': 'आज आपके इंफ्रास्ट्रक्चर में क्या हो रहा है।',

        'Welcome back': 'वापसी पर स्वागत है',

        'Logout': 'लॉग आउट',

        'Settings': 'सेटिंग्स',

        'My Images': 'मेरी छवियां',

        'Custom CDN Rules': 'कस्टम CDN नियम',

        'Priority Support': 'प्राथमिकता समर्थन',

        'Community Support': 'समुदाय का समर्थन',

        'Pricing': 'कीमत',

        'ImgNodus | AI-Native Image Infrastructure for Developers': 'ImgNodus | डेवलपर्स के लिए AI-आधारित छवि बुनियादी ढांचा',
        'Infrastructure for <span>High-Scale</span> Image Delivery.': '<span>उच्च-स्तर</span> छवि वितरण के लिए बुनियादी ढांचा।',
        "Join India's fastest growing brands optimizing 100M+ assets daily. Lightning fast delivery with zero infrastructure management.": "रोजाना 100M+ एसेट ऑप्टिमाइज़ करने वाले भारत के सबसे तेज़ी से बढ़ते ब्रांड्स से जुड़ें। बिना किसी इंफ्रास्ट्रक्चर मैनेजमेंट के तेज़ डिलीवरी।",
        'Start Building Now': 'अभी बनाना शुरू करें',
        'Try Playground': 'प्लेग्राउंड आज़माएं',
        'NEW ENGINE v4.0 LIVE': 'नया इंजन V4.0 लाइव',
        'Secure the <span>Future</span> of Global Scale.': 'वैश्विक स्तर के <span>भविष्य</span> को सुरक्षित करें।',
        "Scaling image delivery from zero to billions. Enterprise-grade security for India's most ambitious startups.": "शून्य से अरबों तक छवि वितरण बढ़ाएं। भारत के सबसे महत्वाकांक्षी स्टार्टअप के लिए एंटरप्राइज़-स्तरीय सुरक्षा।",
        'View Enterprise Plans': 'एंटरप्राइज़ योजनाएं देखें',
        'APIs that <span>Developers</span> Actually Love.': 'वे API जो <span>डेवलपर्स</span> वास्तव में पसंद करते हैं।',
        'Built-in SDKs for Next.js, Flutter, and Python. Deploy image optimization in 3 lines of code.': 'Next.js, Flutter और Python के लिए बिल्ट-इन SDK। कोड की 3 पंक्तियों में छवि ऑप्टिमाइज़ेशन लागू करें।',
        'Read Documentation': 'दस्तावेज़ पढ़ें',
        'Empowering High-Growth Digital Ecosystems': 'उच्च-विकास डिजिटल पारिस्थितिकी तंत्र को सशक्त बनाना',
        'Images Optimized': 'तस्वीरें ऑप्टिमाइज़्ड',
        'Active Developers': 'सक्रिय डेवलपर्स',
        'Edge Locations': 'एज स्थान',
        'Uptime SLA': 'अपटाइम SLA',
        'Deliver like a <span>Global Giant</span>': 'एक <span>ग्लोबल जाइंट</span> की तरह डिलीवर करें',
        'Enterprise-grade primitives for every stage of your asset pipeline. No cold starts, no performance overhead.': 'आपकी एसेट पाइपलाइन के हर चरण के लिए प्रिमिटिव। कोई कोल्ड स्टार्ट नहीं, कोई प्रदर्शन ओवरहेड नहीं।',
        'Smart WebP & AVIF': 'स्मार्ट WebP और AVIF',
        'Automatically serve the most efficient format based on device capability. Save up to 80% bandwidth without visual loss.': 'डिवाइस क्षमता के आधार पर सबसे कुशल प्रारूप परोसें।',
        'Dev-Native Storage': 'देव-नेटिव स्टोरेज',
        'S3-compatible bucket infrastructure directly integrated with our CDN. Zero-latency origin fetch for every developer.': 'हमारे CDN के साथ जुड़ा S3-संगत बकेट इंफ्रास्ट्रक्चर।',
        'Enterprise Security': 'उद्यम सुरक्षा',
        'Signed URLs, IP-whitelisting, and origin protection out of the box. SOC2 Type II compliant infrastructure.': 'हस्ताक्षरित URL, IP-वाइटलिस्टिंग, और उत्पत्ति सुरक्षा।',
        'Global Edge Network': 'ग्लोबल एज नेटवर्क',
        'Over 250 edge locations globally. Your images are cached inches away from your users, wherever they are.': 'विश्व स्तर पर 250+ एज स्थान।',
        'AI-Powered Optimization': 'AI-संचालित ऑप्टिमाइज़ेशन',
        'Neural compression algorithms that learn your content patterns. Smart cropping, face detection, and auto-enhancement.': 'आपकी सामग्री पैटर्न सीखने वाले न्यूरल कम्प्रेशन एल्गोरिदम।',
        'CLI & SDK First': 'CLI और SDK',
        'Full-featured CLI tool with npm, pip, and go packages. Integrate image optimization into your CI/CD pipeline.': 'आपके पाइपलाइन में पूरी तरह से चित्रित CLI टूल।',
        'Live API <span>Playground</span>': 'लाइव API <span>प्लेग्राउंड</span>',
        'Experience our optimization engine in real-time. Upload an image to see the razor-sharp results.': 'वास्तविक समय में हमारे इंजन का अनुभव करें।',
        'Drop an image here': 'अपनी छवि यहाँ छोड़ें',
        'or click to browse files': 'या फ़ाइल ब्राउज़ करें',
        'Scale without <span>Surprise</span>': 'बिना <span>आश्चर्य</span> के स्केल करें',
        'Simple, predictable pricing for teams of all sizes. No hidden fees, no bandwidth overages.': 'सभी आकारों की टीमों के लिए सरल मूल्य निर्धारण।',
        'Developer Free': 'डेवलपर मुफ़्त',
        'forever': 'हमेशा के लिए',
        'Get Started Free': 'मुफ़्त शुरू करें',
        'Pro Scale': 'प्रो स्केल',
        'month': 'महीना',
        'Upgrade to Pro': 'प्रो में अपग्रेड करें',
        'Ready to <span>Transform</span> Your Image Pipeline?': 'अपनी छवि पाइपलाइन को <span>बदलने</span> के लिए तैयार हैं?',
        "Set up your infrastructure in minutes. No credit card required to start. Leading India's image infrastructure evolution.": "मिनटों में अपना इंफ्रास्ट्रक्चर सेट अप करें।",
        'Read the Docs': 'डॉक्स पढ़ें',
        'Loved by <span>Founders</span>': '<span>संस्थापकों</span> का प्यार',
        'See what innovators across India are saying about our next-generation image infrastructure.': 'देखें पूरे भारत में लोग हमारे इंफ्रास्ट्रक्चर के बारे में क्या कह रहे हैं।',
        'Product': 'उत्पाद',
        'Company': 'कंपनी',
        'Resources': 'संसाधन',
        'Developers': 'डेवलपर्स',
        'Terms of Use': 'उपयोग की शर्तें',
        'Privacy Policy': 'गोपनीयता नीति',
        'Core Platform': 'मुख्य प्लेटफॉर्म',
        'Nodal Processing': 'नोडल प्रोसेसिंग',
        'Chain image operations effortlessly.': 'छवि संचालन को सहजता से लिंक करें।',
        'Real-time Optimization': 'रियल-टाइम ऑप्टिमाइज़ेशन',
        'Auto-WebP, compression & more.': 'ऑटो-WebP, कम्प्रेशन और बहुत कुछ।',
        'API Reference': 'API संदर्भ',
        'Robust APIs for every language.': 'हर भाषा के लिए मजबूत API।',
        'Support': 'सपोर्ट',
        'Get in touch with our team.': 'हमारी टीम से संपर्क करें।',
        'Login': 'लॉगिन',
        'Sign Up': 'साइन अप',
    },
    gm: {
        'Here\'s what\'s happening with your infrastructure today.': 'Das passiert heute mit Ihrer Infrastruktur.',

        'Here\'s what\'s happening with your infrastructure today.': 'Das passiert heute mit Ihrer Infrastruktur.',

        'ImgNodus | AI-Native Image Infrastructure for Developers': 'ImgNodus | KI-Native Bildinfrastruktur für Entwickler',
        'Infrastructure for <span>High-Scale</span> Image Delivery.': 'Infrastruktur für <span>hochskalierbare</span> Bildbereitstellung.',
        'Start Building Now': 'Jetzt loslegen',
        'Try Playground': 'Playground ausprobieren',
        'NEW ENGINE v4.0 LIVE': 'NEUE ENGINE V4.0 LIVE',
        'Secure the <span>Future</span> of Global Scale.': 'Sichern Sie die <span>Zukunft</span> auf globaler Ebene.',
        'View Enterprise Plans': 'Unternehmenspläne anzeigen',
        'Read Documentation': 'Dokumentation lesen',
        'Empowering High-Growth Digital Ecosystems': 'Förderung wachstumsstarker digitaler Ökosysteme',
        'Images Optimized': 'Bilder optimiert',
        'Active Developers': 'Aktive Entwickler',
        'Edge Locations': 'Edge-Standorte',
        'Uptime SLA': 'Verfügbarkeits-SLA',
        'Deliver like a <span>Global Giant</span>': 'Liefern Sie wie ein <span>globaler Gigant</span>',
        'Live API <span>Playground</span>': 'Live-API-<span>Playground</span>',
        'Drop an image here': 'Bild hier ablegen',
        'Scale without <span>Surprise</span>': 'Skalieren ohne <span>Überraschungen</span>',
        'Developer Free': 'Entwickler Kostenlos',
        'forever': 'für immer',
        'Get Started Free': 'Kostenlos starten',
        'Pro Scale': 'Pro-Skalierung',
        'month': 'Monat',
        'Upgrade to Pro': 'Auf Pro upgraden',
        'Ready to <span>Transform</span> Your Image Pipeline?': 'Bereit Ihre Bildpipeline zu <span>transformieren</span>?',
        'Read the Docs': 'Dokumentation lesen',
        'Loved by <span>Founders</span>': 'Von <span>Gründern</span> geliebt',
        'Product': 'Produkt',
        'Company': 'Unternehmen',
        'Resources': 'Ressourcen',
        'Terms of Use': 'Nutzungsbedingungen',
        'Privacy Policy': 'Datenschutzrichtlinie',
    },
    jn: {
        'Here\'s what\'s happening with your infrastructure today.': '本日のインフラの状況はこちらです。',

        'Here\'s what\'s happening with your infrastructure today.': '本日のインフラの状況はこちらです。',

        'ImgNodus | AI-Native Image Infrastructure for Developers': 'ImgNodus | 開発者向けAIネイティブ画像インフラストラクチャ',
        'Infrastructure for <span>High-Scale</span> Image Delivery.': '<span>大規模</span>画像配信インフラストラクチャ。',
        'Start Building Now': '今すぐ構築を開始',
        'Try Playground': 'プレイグラウンドを試す',
        'NEW ENGINE v4.0 LIVE': '新エンジン v4.0 ライブ',
        'Secure the <span>Future</span> of Global Scale.': 'グローバルスケールの<span>未来</span>を確保する。',
        'View Enterprise Plans': 'エンタープライズプランを見る',
        'Read Documentation': 'ドキュメントを読む',
        'Empowering High-Growth Digital Ecosystems': '高成長デジタルエコシステムを支援',
        'Images Optimized': '最適化された画像',
        'Active Developers': 'アクティブな開発者',
        'Edge Locations': 'エッジロケーション',
        'Uptime SLA': '稼働率 SLA',
        'Deliver like a <span>Global Giant</span>': '<span>世界的巨人</span>のように配信',
        'Live API <span>Playground</span>': 'ライブAPI<span>プレイグラウンド</span>',
        'Drop an image here': 'ここに画像をドロップ',
        'Scale without <span>Surprise</span>': '<span>驚き</span>なしでスケーリング',
        'Developer Free': '開発者向け無料',
        'forever': '永久',
        'Get Started Free': '無料で開始',
        'Pro Scale': 'プロスケール',
        'month': '月',
        'Upgrade to Pro': 'プロにアップグレード',
        'Ready to <span>Transform</span> Your Image Pipeline?': '画像パイプラインを<span>変革</span>する準備はできましたか？',
        'Read the Docs': 'ドキュメントを読む',
        'Loved by <span>Founders</span>': '<span>創業者</span>に愛されています',
        'Product': '製品',
        'Company': '企業',
        'Resources': 'リソース',
        'Terms of Use': '利用規約',
        'Privacy Policy': 'プライバシーポリシー',
    }
    // New dictionary additions for Login, Signup, Dashboard!
    // Since there's too much to translate manually per word, we inject script-based broad replace per lang
}

// Add testimonials replacement mappings
const testimonialMappings = {
    'en': {
        name1: 'Sarah Jenkins', role1: 'VP Engineering, TechFlow US', img1: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150&h=150',
        name2: 'Michael Lawson', role2: 'CTO, GlobalLogix', img2: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150&h=150',
        name3: 'Emily Chen', role3: 'Product Head, OmniCommerce', img3: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
    },
    'gm': {
        name1: 'Lukas Weber', role1: 'CTO, RetailCart Bayern', img1: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=150&h=150',
        name2: 'Sophie Wagner', role2: 'Gründerin, Techify', img2: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150&h=150',
        name3: 'Felix Müller', role3: 'CPO, ZappDeli GmbH', img3: 'https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&q=80&w=150&h=150'
    },
    'jn': {
        name1: 'Kenji Sato', role1: 'CTO, RetailCart Tokyo', img1: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=150&h=150',
        name2: 'Yumi Takahashi', role2: 'CPO, Techify Japan', img2: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150&h=150',
        name3: 'Hiroshi Tanaka', role3: 'Founder, ZappDeli', img3: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150&h=150'
    },
    'hn': {
        name1: 'Aarushi Desai', role1: 'CTO, RetailCart India', img1: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150&h=150',
        name2: 'Vikram Patel', role2: 'Founder, Techify', img2: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=150&h=150',
        name3: 'Neha Gupta', role3: 'CPO, ZappDeli', img3: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150&h=150'
    }
}

const flags = {
    'en': 'https://flagcdn.com/w40/us.png',
    'hn': 'https://flagcdn.com/w40/in.png',
    'gm': 'https://flagcdn.com/w40/de.png',
    'jn': 'https://flagcdn.com/w40/jp.png'
};

// Ensure the root paths work properly
for (const lang of langs) {
    for (const file of files) {
        if (!fs.existsSync(file)) continue;

        let content = fs.readFileSync(file, 'utf-8');
        
        // Fix asset and core paths
        content = content.replace(/href="css\//g, 'href="../css/');
        content = content.replace(/src="js\//g, 'src="../js/');
        content = content.replace(/src="assets\//g, 'src="../assets/');
        content = content.replace(/url\('assets\//g, "url('../assets/");
        
        // Link to other root files correctly by pointing locally in the language folder
        // The user wants ALL pages in their respective folder ("sb ka languge me dahsbaord wagera bana de")
        // No need to prefix with "../" anymore for html links among themselves because they are all in the same lang folder.
        // But the previous run replaced them with "../". Let's do a fresh read from ROOT.
        
        // Wait, if we read from root, we just shouldn't replace the .html links! They naturally link to the same folder level!
        // We only replace firebase-auth since auth redirects to index.html.
        
        // Inject Country Flag into Navbar right before Sign Up button!
        
        // Remove Root's Globe lang-selector entirely for locale sub-folder and replace with static country flag navigating back to global root.
        
        // Remove Root's Globe lang-selector entirely for locale sub-folder and replace with static country flag navigating back to global root.
        const flagHtml = `<a href="../" class="nav-item btn" style="padding: 0; background:transparent; border:none; margin-right:1rem;" title="Back to Global Web"><img src="${flags[lang]}" style="height: 20px; width: auto; border-radius: 2px;" alt="${lang} Flag" /></a>`;
        
        // Find and replace the lang-selector div block
        content = content.replace(/<div class="lang-selector">([\s\S]*?)<\/div>/i, flagHtml);
        
        // Remove old faulty bindings
        content = content.replace(/(<a[^>]*href="signup\.html"[^>]*>Sign Up[^<]*<\/a>)\s*<img[^>]*>/i, '$1');
        
        // For Dashboard topnav
        content = content.replace(/(<div class="top-nav-avatar-wrap">)/i, flagHtml + '$1');

        if (lang === 'hn') {
            // Apply Indian Theme css override
            content = content.replace('</head>', `
    <style>
        :root {
            --primary: #FF9933;    /* Saffron */
            --primary-dark: #ea580c;
            --primary-bg: #fff7ed;
            --secondary: #138808;  /* Green */
            --tertiary: #000080;   /* Navy Blue */
        }
        body { font-family: 'Inter', 'Noto Sans Devanagari', sans-serif; }
    </style>
</head>`);
        }

        // Apply translations
        if (lang !== 'en' && translations[lang]) {
            for (const [enStr, transStr] of Object.entries(translations[lang])) {
                content = content.split(enStr).join(transStr);
            }
            
            // Translate Dashboard specifics
            if (lang === 'gm') {
                content = content.split('Total Active Files').join('Aktive Dateien');
                content = content.split('Dashboard').join('Übersicht');
                content = content.split('API Keys').join('API-Schlüssel');
                content = content.split('Create New Key').join('Neuen Schlüssel erstellen');
                content = content.split('Folders').join('Ordner');
            } else if (lang === 'jn') {
                content = content.split('Total Active Files').join('総アクティブファイル');
                content = content.split('Dashboard').join('ダッシュボード');
                content = content.split('API Keys').join('APIキー');
                content = content.split('Create New Key').join('新しいキーを作成');
                content = content.split('Folders').join('フォルダ');
            } else if (lang === 'hn') {
                content = content.split('Total Active Files').join('कुल सक्रिय फ़ाइलें');
                content = content.split('Dashboard').join('डैशबोर्ड');
                content = content.split('API Keys').join('API कुंजियाँ');
                content = content.split('Create New Key').join('नई कुंजी बनाएँ');
                content = content.split('Billing & Usage').join('बिलिंग और उपयोग');
                content = content.split('Folders').join('फ़ोल्डर');
            }
        }
        
        // Testimonials swap
        const t = testimonialMappings[lang] || testimonialMappings['en'];
        content = content.split('Aarushi Desai').join(t.name1);
        content = content.split('CTO, RetailCart India').join(t.role1);
        content = content.split('https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150&h=150').join(t.img1);

        content = content.split('Vikram Patel').join(t.name2);
        content = content.split('Founder, Techify').join(t.role2);
        content = content.split('https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=150&h=150').join(t.img2);

        content = content.split('Neha Gupta').join(t.name3);
        content = content.split('CPO, ZappDeli').join(t.role3);
        content = content.split('https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&q=80&w=150&h=150').join(t.img3);
        
        fs.writeFileSync(path.join(lang, file), content);
    }
    
    // Process FAQ directory
    const faqDir = path.join(__dirname, 'faq');
    if (fs.existsSync(faqDir)) {
        const langFaqDir = path.join(lang, 'faq');
        if (!fs.existsSync(langFaqDir)) fs.mkdirSync(langFaqDir);
        
        fs.readdirSync(faqDir).forEach(faqFile => {
            if (!faqFile.endsWith('.html')) return;
            
            let content = fs.readFileSync(path.join(faqDir, faqFile), 'utf-8');
            
            // Fix asset and core paths pointing one level up because the file is in 'faq/'
            content = content.replace(/href="\.\.\/css\//g, 'href="../../css/');
            content = content.replace(/src="\.\.\/js\//g, 'src="../../js/');
            content = content.replace(/src="\.\.\/assets\//g, 'src="../../assets/');
            
            // Inject Country Flag into Navbar
            const flagHtml = `<img src="${flags[lang]}" style="height: 20px; width: auto; border-radius: 2px; margin-left: 0.5rem;" alt="Lang" />`;
            content = content.replace(/(<a[^>]*href="\.\.\/signup\.html"[^>]*>Sign Up[^<]*<\/a>)/i, '$1 ' + flagHtml);
            content = content.replace(/(<div class="top-nav-avatar-wrap">)/i, flagHtml + '$1');

            if (lang === 'hn') {
                content = content.replace('</head>', `
        <style>
            :root {
                --primary: #FF9933; --primary-dark: #ea580c; --primary-bg: #fff7ed;
                --secondary: #138808; --tertiary: #000080;
            }
            body { font-family: 'Inter', 'Noto Sans Devanagari', sans-serif; }
        </style>
    </head>`);
            }
            
            // Apply translations to FAQs as well
            if (lang !== 'en' && translations[lang]) {
                for (const [enStr, transStr] of Object.entries(translations[lang])) {
                    content = content.split(enStr).join(transStr);
                }
            }

            fs.writeFileSync(path.join(langFaqDir, faqFile), content);
        });
    }
}
console.log("Translation process finished successfully.");
