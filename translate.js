const fs = require('fs');
const path = require('path');

const files = ['index.html', 'privacy.html', 'terms.html'];
const langs = ['en', 'hn', 'gm', 'jn'];

for (const lang of langs) {
    if (!fs.existsSync(lang)) fs.mkdirSync(lang);
}

// Translations mapping
const translations = {
    hn: {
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
        'Terms of Use': 'उपयोग की शर्तें',
        'Privacy Policy': 'गोपनीयता नीति',
    },
    gm: {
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
}

// Ensure the root paths work properly
for (const lang of langs) {
    for (const file of files) {
        let content = fs.readFileSync(file, 'utf-8');
        
        // Fix asset and core paths
        content = content.replace(/href="css\//g, 'href="../css/');
        content = content.replace(/src="js\//g, 'src="../js/');
        content = content.replace(/src="assets\//g, 'src="../assets/');
        
        // Link to other root files correctly
        const rootFiles = ['login.html', 'signup.html', 'dashboard.html', 'docs.html'];
        for(let rFile of rootFiles) {
             content = content.split('"' + rFile + '"').join('"../' + rFile + '"');
        }

        // Intra-language linking for privacy and terms and index
        for(let lFile of files) {
             content = content.split('"../' + lFile + '"').join('"' + lFile + '"');
        }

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
        }
        
        fs.writeFileSync(path.join(lang, file), content);
    }
}
console.log("Translation process finished successfully.");
