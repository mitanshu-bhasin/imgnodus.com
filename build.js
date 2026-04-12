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

// Helper to minify HTML (robust-ish for a script)
function minifyHTML(html) {
    const placeholders = [];
    // Protect pre, code, script, style from whitespace collapsing
    const protectedTagRegex = /<(pre|code|script|style)[\s\S]*?<\/\1>/gi;
    
    let processed = html.replace(protectedTagRegex, (match) => {
        placeholders.push(match);
        return `___HTML_MIN_PLACEHOLDER_${placeholders.length - 1}___`;
    });

    processed = processed
        .replace(/<!--[\s\S]*?-->/g, '') // remove comments
        .replace(/>\s+</g, '><')          // remove space between tags
        .replace(/\s{2,}/g, ' ')         // collapse multiple spaces
        .trim();

    // Restore protected tags
    return processed.replace(/___HTML_MIN_PLACEHOLDER_(\d+)___/g, (match, id) => {
        return placeholders[parseInt(id)];
    });
}

function copyRecursiveSync(src, dest) {
    const exists = fs.existsSync(src);
    const stats = exists && fs.statSync(src);
    const isDirectory = exists && stats.isDirectory();
    if (isDirectory) {
        if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
        fs.readdirSync(src).forEach((childItemName) => {
            copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
        });
    } else {
        fs.copyFileSync(src, dest);
    }
}

// Function to recursively process and minify HTML files
function processHtmlFiles(dir, relativeDir = '') {
    if (!fs.existsSync(dir)) return;
    const items = fs.readdirSync(dir);
    
    items.forEach(item => {
        const fullPath = path.join(dir, item);
        const relPath = path.join(relativeDir, item);
        const stats = fs.statSync(fullPath);

        if (stats.isDirectory()) {
            // Skip dist, node_modules, and hidden folders
            if (item === 'dist' || item === 'node_modules' || item.startsWith('.') || item === 'assets') return;
            
            const destSubDir = path.join(distDir, relPath);
            if (!fs.existsSync(destSubDir)) fs.mkdirSync(destSubDir, { recursive: true });
            processHtmlFiles(fullPath, relPath);
        } else if (item.endsWith('.html')) {
            const content = fs.readFileSync(fullPath, 'utf8');
            const destPath = path.join(distDir, relPath);
            
            // Ensure parent directory exists
            fs.mkdirSync(path.dirname(destPath), { recursive: true });
            
            fs.writeFileSync(destPath, minifyHTML(content));
            console.log(`📄 Minified ${relPath}`);
        }
    });
}

function build() {
    console.log('🚀 Starting build process...');

    // 1. Clear/Create dist
    if (fs.existsSync(distDir)) {
        fs.rmSync(distDir, { recursive: true, force: true });
    }
    fs.mkdirSync(distDir, { recursive: true });
    console.log('✅ Created dist directory');

    // 2. Process all HTML files recursively
    processHtmlFiles(__dirname);

    // 3. Minify CSS
    const cssFiles = fs.readdirSync('css').filter(f => f.endsWith('.css'));
    cssFiles.forEach(file => {
        const content = fs.readFileSync(path.join('css', file), 'utf8');
        fs.writeFileSync(path.join(distDir, 'css', file), minifyCSS(content));
        console.log(`🎨 Minified ${file}`);
    });

    // 4. Minify JS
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
