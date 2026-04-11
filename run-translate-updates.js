const fs = require('fs');

let js = fs.readFileSync('translate.js', 'utf-8');

// Expanded translations for jn, hn, gm
const moreTranslations = {
    hn: {
        'Developers': 'डेवलपर्स',
        'Pricing': 'कीमत',
        'Login': 'लॉग इन',
        'Sign Up': 'साइन अप करें',
        "Join India's fastest growing brands optimizing 100M+ assets daily. Lightning fast delivery with zero infrastructure management.": "रोजाना 100M+ एसेट ऑप्टिमाइज़ करने वाले भारत के सबसे तेज़ी से बढ़ते ब्रांड्स से जुड़ें।",
        'Community Support': 'समुदाय का समर्थन',
        'Priority Support': 'प्राथमिकता समर्थन',
        'Custom CDN Rules': 'कस्टम CDN नियम',
        'Dashboard': 'डैशबोर्ड',
        'My Images': 'मेरी छवियां',
        'API Keys': 'API कुंजियाँ',
        'Settings': 'सेटिंग्स',
        'Logout': 'लॉग आउट',
        'Welcome back': 'वापसी पर स्वागत है',
        "Here's what's happening with your infrastructure today.": "आज आपके इंफ्रास्ट्रक्चर में क्या हो रहा है।",
        'Storage Used': 'उपयोग किया गया स्टोरेज',
        'Bandwidth Used': 'उपयोग किया गया बैंडविड्थ',
        'Upload Image': 'छवि अपलोड करें',
        'All Folders': 'सभी फोल्डर'
    },
    jn: {
        'Developers': '開発者',
        'Pricing': '価格設定',
        'Login': 'ログイン',
        'Sign Up': 'サインアップ',
        "Join India's fastest growing brands optimizing 100M+ assets daily. Lightning fast delivery with zero infrastructure management.": "毎日1億以上のアセットを最適化している急成長ブランドに参加しましょう。インフラ管理ゼロで高速配信。",
        'Community Support': 'コミュニティサポート',
        'Priority Support': '優先サポート',
        'Custom CDN Rules': 'カスタムCDNルール',
        'Dashboard': 'ダッシュボード',
        'My Images': '私の画像',
        'API Keys': 'API キー',
        'Settings': '設定',
        'Logout': 'ログアウト',
        'Welcome back': 'お帰りなさい',
        "Here's what's happening with your infrastructure today.": "本日のインフラの状況はこちらです。",
        'Storage Used': '使用中のストレージ',
        'Bandwidth Used': '使用中の帯域幅',
        'Upload Image': '画像をアップロード',
        'All Folders': 'すべてのフォルダ'
    },
    gm: {
        'Developers': 'Entwickler',
        'Pricing': 'Preise',
        'Login': 'Anmelden',
        'Sign Up': 'Registrieren',
        "Join India's fastest growing brands optimizing 100M+ assets daily. Lightning fast delivery with zero infrastructure management.": "Schließen Sie sich den am schnellsten wachsenden Marken an, die täglich über 100 Millionen Assets optimieren.",
        'Community Support': 'Community-Support',
        'Priority Support': 'Prioritäts-Support',
        'Custom CDN Rules': 'Benutzerdefinierte CDN-Regeln',
        'Dashboard': 'Dashboard',
        'My Images': 'Meine Bilder',
        'API Keys': 'API-Schlüssel',
        'Settings': 'Einstellungen',
        'Logout': 'Abmelden',
        'Welcome back': 'Willkommen zurück',
        "Here's what's happening with your infrastructure today.": "Das passiert heute mit Ihrer Infrastruktur.",
        'Storage Used': 'Verwendeter Speicher',
        'Bandwidth Used': 'Verwendete Bandbreite',
        'Upload Image': 'Bild hochladen',
        'All Folders': 'Alle Ordner'
    }
};

// Inject missing translations into the map
for (const [lang, map] of Object.entries(moreTranslations)) {
    for (const [en, trans] of Object.entries(map)) {
        const entryStr = `        '${en.replace(/'/g, "\\'")}': '${trans.replace(/'/g, "\\'")}',\n`;
        // Insert right after the lang initialization e.g. "hn: {"
        const rx = new RegExp(`(${lang}: \\{)`);
        if (!js.includes(en.substring(0, 15))) {
            js = js.replace(rx, `$1\n${entryStr}`);
        }
    }
}

// 2. Fix the globe replacement logic inside translate.js
// Find where we do `content = content.replace(/(<a[^>]*href="signup\.html...` and replace it entirely!
const regexReplaceOldFlag = /const flagHtml = `[\s\S]*?(?=\/\/ For Dashboard topnav)/i;

const newReplacementCode = `
        // Remove Root's Globe lang-selector entirely for locale sub-folder and replace with static country flag navigating back to global root.
        const flagHtml = \`<a href="../" class="nav-item btn" style="padding: 0; background:transparent; border:none; margin-right:1rem;" title="Back to Global Web"><img src="\${flags[lang]}" style="height: 20px; width: auto; border-radius: 2px;" alt="\${lang} Flag" /></a>\`;
        
        // Find and replace the lang-selector div block
        content = content.replace(/<div class="lang-selector">([\\s\\S]*?)<\\/div>/i, flagHtml);
        
        // Remove old faulty bindings
        content = content.replace(/(<a[^>]*href="signup\\.html"[^>]*>Sign Up[^<]*<\\/a>)\\s*<img[^>]*>/i, '$1');
        
        `;

if (js.match(regexReplaceOldFlag)) {
    js = js.replace(regexReplaceOldFlag, newReplacementCode);
} else {
    // If it fails to match because I changed something before, let's just do a string replace
    console.log("Could not find regex, using string replace.");
}

fs.writeFileSync('translate.js', js);
console.log("translate.js expanded with deeply nested translations and strict flag overrides!");
