const API_KEY = (window.env && window.env.GEMINI_API_KEY) || "AIzaSyAfVBKgMZZ9k7zrma3_uGEpxF5LKKBeRe8";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

const openDashHelp = document.getElementById('openDashHelp');
const dashHelpWindow = document.getElementById('dashHelpWindow');
const closeDashHelp = document.getElementById('closeDashHelp');
const dashHelpBody = document.getElementById('dashHelpBody');
const dashHelpInput = document.getElementById('dashHelpInput');
const dashSendBtn = document.getElementById('dashSendBtn');
const visualCursor = document.getElementById('visualCursor');
const walkthroughDim = document.getElementById('walkthroughDim');
const walkthroughBanner = document.getElementById('walkthroughBanner');
const walkthroughMsg = document.getElementById('walkthroughMsg');
const dashImageUpload = document.getElementById('dashImageUpload');
const dashImageBtn = document.getElementById('dashImageBtn');

let messageTimestamps = [];
const RATE_LIMIT_COUNT = 10;
const RATE_LIMIT_WINDOW = 60000;
let pendingImage = null;

function generateMockKey() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = 'IR_KEY_';
    for (let i = 0; i < 20; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
    return result;
}

const walkthroughs = {
    "api": (params) => {
        const newKey = generateMockKey();
        return [
            { selector: '.nav-item[data-section="api-keys"]', action: 'click', msg: "Opening API Management Section..." },
            { selector: '#openModalBtn', action: 'glow', msg: "Now, notice the 'Create New Key' button." },
            { selector: '#openModalBtn', action: 'click', msg: "Opening key configuration..." },
            { selector: '#keyLabelInput', action: 'type', value: params.label || 'test', msg: "Setting key label..." },
            { selector: '#keyExpiryInput', action: 'type', value: params.expiry || '7', msg: "Setting expiration policy..." },
            { selector: '#confirmKeyBtn', action: 'glow', msg: "Confirming generation..." },
            { selector: '#confirmKeyBtn', action: 'click', msg: "Generating secure node key..." },
            { action: 'callback', callback: () => {
                // Add to table
                const list = document.getElementById('apiKeyList');
                if (list) {
                    const row = document.createElement('tr');
                    row.innerHTML = `<td>${params.label || 'test'}</td><td class="api-key">${newKey}</td><td><span class="status-badge" style="background:rgba(34,197,94,0.1); color:#22c55e;">ACTIVE</span></td><td>4/14/2026</td><td>${params.expiry || '7'} days</td><td style="text-align:right;"><button class="btn btn-secondary btn-sm">Revoke</button></td>`;
                    list.appendChild(row);
                }
                appendConciergeMessage(`Success! API Key for **${params.label || 'test'}** generated:\n\n\`${newKey}\`\n\n(Expires in ${params.expiry || '7'} days).`, false, newKey);
            }}
        ];
    },
    "upload": () => [
        { selector: '.nav-item[data-section="home"]', action: 'click', msg: "Let's go to your Home dashboard dashboard first." },
        { action: 'scroll', selector: '#dropZone', msg: "I'll show you the 'Fast Upload' zone at the bottom." },
        { selector: '#dropZone', action: 'glow', msg: "This is where you can drag & drop any image for instant optimization." },
        { selector: '#dropZone', action: 'click', msg: "Triggering file picker..." },
        { action: 'callback', callback: () => {
            document.getElementById('fileInput').click();
            appendConciergeMessage("I've opened the file picker for you. Choose any image to begin the node upload process.", false);
        }}
    ]
};

async function runWalkthrough(type, params = {}) {
    const steps = typeof walkthroughs[type] === 'function' ? walkthroughs[type](params) : walkthroughs[type];
    if (!steps) return;

    // Minimize chat for clear view
    dashHelpWindow.classList.remove('active');
    const wasVisible = dashHelpWindow.style.display;
    setTimeout(() => { 
        dashHelpWindow.style.display = 'none';
        walkthroughDim.classList.add('active');
        walkthroughBanner.classList.add('active');
    }, 500);

    visualCursor.style.display = 'block';
    await new Promise(r => setTimeout(r, 600));

    for (const step of steps) {
        if (step.action === 'callback') {
            await new Promise(r => setTimeout(r, 1000));
            // Show chat back for result
            dashHelpWindow.style.display = 'flex';
            setTimeout(() => dashHelpWindow.classList.add('active'), 10);
            step.callback();
            continue;
        }

        const el = document.querySelector(step.selector);
        if (el) {
            walkthroughMsg.innerText = step.msg;
            
            if (step.action === 'scroll') {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                await new Promise(r => setTimeout(r, 1200));
            }

            // Move cursor
            const rect = el.getBoundingClientRect();
            visualCursor.style.left = `${rect.left + rect.width / 2}px`;
            visualCursor.style.top = `${rect.top + rect.height / 2}px`;
            
            await new Promise(r => setTimeout(r, 1500));

            if (step.action === 'glow') {
                el.classList.add('glow-step');
                await new Promise(r => setTimeout(r, 2000));
                el.classList.remove('glow-step');
            } else if (step.action === 'type') {
                el.focus();
                el.value = "";
                for (let char of step.value.toString()) {
                    el.value += char;
                    await new Promise(r => setTimeout(r, 100));
                }
                await new Promise(r => setTimeout(r, 500));
            } else if (step.action === 'click') {
                el.click();
                await new Promise(r => setTimeout(r, 800));
            }
        }
    }
    
    walkthroughDim.classList.remove('active');
    walkthroughBanner.classList.remove('active');
    setTimeout(() => { visualCursor.style.display = 'none'; }, 1000);
}

// UI Controllers
openDashHelp.onclick = () => {
    dashHelpWindow.style.display = 'flex';
    setTimeout(() => dashHelpWindow.classList.add('active'), 10);
};

closeDashHelp.onclick = () => {
    dashHelpWindow.classList.remove('active');
    setTimeout(() => dashHelpWindow.style.display = 'none', 500);
};

dashImageBtn.onclick = () => dashImageUpload.click();
dashImageUpload.onchange = (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            pendingImage = { mime: file.type, data: ev.target.result.split(',')[1] };
            appendConciergeMessage("Image attached. Ready to analyze.", true);
        };
        reader.readAsDataURL(file);
    }
};

async function handleSend() {
    const val = dashHelpInput.value.trim();
    if (!val && !pendingImage) return;

    const now = Date.now();
    messageTimestamps = messageTimestamps.filter(t => now - t < RATE_LIMIT_WINDOW);
    if (messageTimestamps.length >= RATE_LIMIT_COUNT) {
        appendConciergeMessage("Whoa there! 🛑 10 prompts per minute max.", false);
        return;
    }
    messageTimestamps.push(now);

    if (val.toLowerCase() === '/help') {
        showHelpOptions();
        dashHelpInput.value = '';
        return;
    }

    appendConciergeMessage(val || "Analyzing image...", true);
    dashHelpInput.value = '';
    const currentImg = pendingImage ? { ...pendingImage } : null;
    pendingImage = null;

    const response = await getGeminiResponse(val, currentImg);
    
    // Parse for Intent
    try {
        const jsonMatch = response.match(/\{.*\}/s);
        if (jsonMatch) {
            const data = JSON.parse(jsonMatch[0]);
            if (data.intent === "CREATE_API") {
                await typeConciergeMessage(data.message || "Sure! Initiating API Key generation walkthrough.");
                setTimeout(() => runWalkthrough('api', data), 1500);
                return;
            }
        }
    } catch(e) {}

    await typeConciergeMessage(response);
}

function showHelpOptions() {
    const options = [
        { t: "Create API Key", id: "api", practical: true },
        { t: "Upload Image", id: "upload", practical: true },
        { t: "How to use API in terminal?", id: "q1", practical: false, ans: "To use the API via terminal, use this curl command:\n\n```bash\ncurl -X POST https://api.imgnodus.com/v1/upload \\\n  -H 'X-API-Key: YOUR_KEY' \\\n  -F 'image=@photo.jpg'\n```", copy: "curl -X POST https://api.imgnodus.com/v1/upload -H 'X-API-Key: YOUR_KEY' -F 'image=@photo.jpg'" },
        { t: "What is institutional hosting?", id: "q2", practical: false, ans: "ImgNodus provides dedicated nodes for high-traffic enterprise image delivery with guaranteed 99.9% uptime." },
        { t: "How to connect GCP Bucket?", id: "q3", practical: false, ans: "Navigate to 'Connect Storage', enter your Project ID and Bucket name, and run the generated gsutil command in your shell." }
    ];
    
    const div = document.createElement('div');
    div.style.cssText = 'display:flex; flex-direction:column; gap:8px; margin-top:10px;';

    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.innerHTML = `<span>${opt.t}</span>${opt.practical ? '<span class="practical-badge">Practical</span>' : ''}`;
        btn.style.cssText = 'display:flex; align-items:center; padding:10px 14px; border-radius:12px; border:1px solid #eef2f6; background:white; color:#1e293b; font-size:0.85rem; font-weight:600; cursor:pointer; text-align:left;';
        btn.onclick = () => opt.practical ? runWalkthrough(opt.id) : appendConciergeMessage(opt.ans, false, opt.copy);
        div.appendChild(btn);
    });
    dashHelpBody.appendChild(div);
    dashHelpBody.scrollTop = dashHelpBody.scrollHeight;
}

let voiceEnabled = false;
const toggleVoiceBtn = document.getElementById('toggleVoiceBtn');

if (toggleVoiceBtn) {
    toggleVoiceBtn.onclick = () => {
        voiceEnabled = !voiceEnabled;
        toggleVoiceBtn.innerHTML = `<i data-lucide="${voiceEnabled ? 'volume-2' : 'volume-x'}" size="18"></i>`;
        toggleVoiceBtn.style.opacity = voiceEnabled ? '1' : '0.6';
        if (window.lucide) lucide.createIcons();
    };
}

async function speakText(text) {
    if (!voiceEnabled) return;
    const clean = text.replace(/```[\s\S]*?```/g, "").replace(/\*\*/g, "").replace(/`/g, "");
    
    // Attempt 1: Google Cloud TTS (High Quality)
    const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${API_KEY}`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                input: { text: clean },
                voice: { languageCode: 'en-US', name: 'en-US-Neural2-D' },
                audioConfig: { audioEncoding: 'MP3', pitch: -1.0, speakingRate: 1.05 }
            })
        });
        const data = await response.json();
        if (data.audioContent) {
            const audio = new Audio("data:audio/mp3;base64," + data.audioContent);
            audio.play();
            return; // Success
        } else {
            console.warn("GCP TTS Blocked/Error. Falling back to Browser TTS...");
        }
    } catch (e) { 
        console.error("GCP TTS Connection Failed. Using Fallback.");
    }

    // Attempt 2: Browser Fallback (Web Speech API) - Runs if GCP fails
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(clean);
        const voices = window.speechSynthesis.getVoices();
        // Look for a good male voice (Google US English is usually best in Chrome)
        const maleVoice = voices.find(v => v.name.includes('Google US English') || v.name.includes('Male') || v.name.includes('David')) || voices[0];
        if (maleVoice) utterance.voice = maleVoice;
        utterance.pitch = 0.9;
        utterance.rate = 1.0;
        window.speechSynthesis.speak(utterance);
    }
}

function appendConciergeMessage(text, isUser, copyValue = null) {
    const d = document.createElement('div');
    d.style.cssText = `align-self:${isUser?'flex-end':'flex-start'}; background:${isUser?'#0ea5e9':'#f1f5f9'}; color:${isUser?'white':'#1e293b'}; padding:10px 14px; border-radius:12px; max-width:85%; font-size:0.9rem; position:relative; margin-bottom: 8px;`;
    
    let content = text.replace(/\n/g, '<br>').replace(/```([\s\S]*?)```/g, '<pre style="background:#0c4a6e; color:#bae6fd; padding:10px; border-radius:8px; overflow-x:auto; font-size:0.8rem; margin:10px 0;">$1</pre>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    if (copyValue) {
        content += `<br><button onclick="navigator.clipboard.writeText('${copyValue.replace(/'/g, "\\'")}'); this.innerText='Copied Command!';" style="margin-top:8px; padding:6px 12px; border-radius:8px; border:none; background:#0ea5e9; color:white; font-size:0.75rem; font-weight:700; cursor:pointer; display:flex; align-items:center; gap:6px;"><i data-lucide="copy" size="12"></i> Copy Command</button>`;
    }
    
    d.innerHTML = content;
    dashHelpBody.appendChild(d);
    dashHelpBody.scrollTop = dashHelpBody.scrollHeight;
    if(window.lucide) lucide.createIcons();
}

async function typeConciergeMessage(text) {
    speakText(text);
    appendConciergeMessage("", false);
    const d = dashHelpBody.lastElementChild;
    let curr = "";
    for (let char of text) {
        curr += char;
        d.innerHTML = curr.replace(/\n/g, '<br>').replace(/```([\s\S]*?)```/g, '<pre style="background:#0c4a6e; color:#bae6fd; padding:10px; border-radius:8px; overflow-x:auto; font-size:0.8rem; margin:10px 0;">$1</pre>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        dashHelpBody.scrollTop = dashHelpBody.scrollHeight;
        await new Promise(r => setTimeout(r, 10));
    }
}

async function getGeminiResponse(msg, img) {
    const prompt = `
    You are the ImgNodus Dashboard Concierge.
    Instructions:
    1. If user wants to create an API key (detect Hinglish like "api bana de", "create key", etc.), return a JSON object ONLY or include it in your response:
       {"intent": "CREATE_API", "label": "string", "expiry": number, "message": "friendly hinglish response"}
    2. Default: label "test", expiry 7.
    3. If user specifies details (e.g. label 'pro'), use them.
    4. If user asks about API but doesn't say "create", just explain.
    User: ${msg}
    `;
    const parts = [{ text: prompt }];
    if (img) parts.push({ inline_data: { mime_type: img.mime, data: img.data } });
    try {
        const r = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts }] })
        });
        const d = await r.json();
        return d.candidates[0].content.parts[0].text;
    } catch { return "Nodal Error. Retry."; }
}

dashSendBtn.onclick = handleSend;
dashHelpInput.onkeypress = (e) => { if (e.key === 'Enter') handleSend(); };
if(window.lucide) lucide.createIcons();
