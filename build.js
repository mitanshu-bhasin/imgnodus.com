const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist');

// Helper to minify CSS
function minifyCSS(content) {
    return content
        .replace(/\/\*[\s\S]*?\*\//g, '') // remove comments
        .replace(/\s+/g, ' ')           // collapse whitespace
        .replace(/ ?([\{\}\:\;\,]) ?/g, '$1') // remove spaces around symbols
        .trim();
}

// Helper to minify JS (very basic)
function minifyJS(content) {
    return content
        .replace(/\/\/.*/g, '')          // remove single-line comments
        .replace(/\/\*[\s\S]*?\*\//g, '') // remove multi-line comments
        .replace(/\s+/g, ' ')           // collapse whitespace
        .trim();
}

function copyRecursiveSync(src, dest) {
    const exists = fs.existsSync(src);
    const stats = exists && fs.statSync(src);
    const isDirectory = exists && stats.isDirectory();
    if (isDirectory) {
        if (!fs.existsSync(dest)) fs.mkdirSync(dest);
        fs.readdirSync(src).forEach((childItemName) => {
            copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
        });
    } else {
        fs.copyFileSync(src, dest);
    }
}

function build() {
    console.log('🚀 Starting build process...');

    // 1. Clear/Create dist
    if (fs.existsSync(distDir)) {
        fs.rmSync(distDir, { recursive: true, force: true });
    }
    fs.mkdirSync(distDir);
    console.log('✅ Created dist directory');

    // 2. Create subdirectories
    ['css', 'js', 'assets', 'faq', 'sdk'].forEach(dir => {
        if (!fs.existsSync(path.join(distDir, dir))) {
            fs.mkdirSync(path.join(distDir, dir));
        }
    });

    // 3. Process HTML files (root)
    const htmlFiles = [
        'index.html', 'dashboard.html', 'signup.html', 
        'login.html', 'docs.html', 'founders.html', 'contact.html', 'reset.html', 'reports.html'
    ];
    htmlFiles.forEach(file => {
        if (fs.existsSync(file)) {
            fs.copyFileSync(file, path.join(distDir, file));
            console.log(`📄 Copied ${file}`);
        }
    });

    // 4. Process FAQ
    if (fs.existsSync('faq/index.html')) {
        fs.copyFileSync('faq/index.html', path.join(distDir, 'faq', 'index.html'));
        console.log('📄 Copied faq/index.html');
    }

    // 5. Process SDK
    if (fs.existsSync('sdk')) {
        const sdkFiles = fs.readdirSync('sdk').filter(f => f.endsWith('.html'));
        sdkFiles.forEach(file => {
            fs.copyFileSync(path.join('sdk', file), path.join(distDir, 'sdk', file));
            console.log(`📄 Copied sdk/${file}`);
        });
    }

    // 5. Minify CSS
    const cssFiles = fs.readdirSync('css').filter(f => f.endsWith('.css'));
    cssFiles.forEach(file => {
        const content = fs.readFileSync(path.join('css', file), 'utf8');
        fs.writeFileSync(path.join(distDir, 'css', file), minifyCSS(content));
        console.log(`🎨 Minified ${file}`);
    });

    // 6. Minify JS
    const jsFiles = fs.readdirSync('js').filter(f => f.endsWith('.js'));
    jsFiles.forEach(file => {
        const content = fs.readFileSync(path.join('js', file), 'utf8');
        fs.writeFileSync(path.join(distDir, 'js', file), minifyJS(content));
        console.log(`⚡ Minified ${file}`);
    });

    // 7. Copy Assets
    if (fs.existsSync('assets')) {
        copyRecursiveSync('assets', path.join(distDir, 'assets'));
        console.log('🖼️ Copied assets');
    }

    console.log('\n✨ Build complete! Production files are in /dist');
}

build();
