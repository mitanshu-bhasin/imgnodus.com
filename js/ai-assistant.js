const API_KEY = (window._env_ && window._env_.GEMINI_API_KEY) || "AIzaSyAfVBKgMZZ9k7zrma3_uGEpxF5LKKBeRe8";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

const chatWindow = document.getElementById('chatWindow');
const closeChat = document.getElementById('closeChat');
const chatBody = document.getElementById('chatBody');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');

let chatHistory = JSON.parse(localStorage.getItem('imgnodus_chat_history')) || [];
let isFirstOpen = true;

// Rate Limiting implementation
const messageTimestamps = [];
const RATE_LIMIT_COUNT = 3;
const RATE_LIMIT_WINDOW = 60000; // 1 minute

function scrollToBottom() {
    setTimeout(() => {
        if (chatBody) chatBody.scrollTop = chatBody.scrollHeight;
    }, 10);
}

function initChat() {
    if (!chatBody) return;
    chatBody.innerHTML = '';
    
    if (chatHistory.length > 0) {
        chatHistory.forEach((msg, index) => {
            if (index === 0 && !msg.isUser) {
                renderGreeting(msg.text);
            } else {
                appendMessage(msg.text, msg.isUser, false);
            }
        });
        showFaqOptions();
        scrollToBottom();
    }
}

function renderGreeting(text) {
    if (!chatBody) return;
    const hours = new Date().getHours();
    let welcome = "Good Morning";
    if (hours >= 12 && hours < 17) welcome = "Good Afternoon";
    else if (hours >= 17) welcome = "Good Evening";

    const container = document.createElement('div');
    container.innerHTML = `
        <h2 class="greeting-text">${welcome}! 👋</h2>
        <p class="sub-greeting">${text}</p>
    `;
    chatBody.appendChild(container);
}

initChat();

// 1. Improved Toggle Logic
function toggleChat(forceClose = false) {
    if (!chatWindow) return;
    
    const isActive = chatWindow.classList.contains('active');
    
    if (isActive || forceClose) {
        chatWindow.classList.remove('active');
        // Wait for CSS transition (0.8s in index.css)
        setTimeout(() => { 
            if (!chatWindow.classList.contains('active')) {
                chatWindow.style.display = 'none'; 
            }
        }, 850);
    } else {
        chatWindow.style.display = 'flex';
        // Force reflow
        chatWindow.offsetHeight;
        chatWindow.classList.add('active');
        
        if (chatHistory.length === 0 && isFirstOpen) {
            isFirstOpen = false;
            const subGreeting = "How can I help you today?";
            renderGreeting(subGreeting);
            chatHistory.push({ text: subGreeting, isUser: false });
            saveHistory();
            showFaqOptions();
        }
    }
}

// Global Click Listener
document.addEventListener('click', (e) => {
    const askBtn = e.target.closest('#askBtn');
    const closeBtn = e.target.closest('#closeChat');

    if (askBtn) {
        e.preventDefault();
        toggleChat();
    } else if (closeBtn) {
        toggleChat(true);
    }
});

function saveHistory() {
    localStorage.setItem('imgnodus_chat_history', JSON.stringify(chatHistory));
}

const imageUpload = document.getElementById('imageUpload');
const imageBtn = document.getElementById('imageBtn');
const imagePreviewContainer = document.getElementById('imagePreviewContainer');

let pendingImage = null;

// Image Handling
imageBtn.addEventListener('click', () => imageUpload.click());

imageUpload.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            pendingImage = {
                mime: file.type,
                data: event.target.result.split(',')[1] // Base64 after comma
            };
            showImagePreview(event.target.result);
        };
        reader.readAsDataURL(file);
    }
});

function showImagePreview(src) {
    imagePreviewContainer.style.display = 'flex';
    imagePreviewContainer.innerHTML = `
        <div style="position: relative;">
            <img src="${src}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px; border: 1px solid #eef2f6;">
            <div id="removeImage" style="position: absolute; top: -5px; right: -5px; background: #ef4444; color: #fff; width: 16px; height: 16px; border-radius: 50%; font-size: 10px; display: flex; align-items: center; justify-content: center; cursor: pointer; border: 2px solid #fff;">&times;</div>
        </div>
    `;
    document.getElementById('removeImage').onclick = () => {
        pendingImage = null;
        imagePreviewContainer.style.display = 'none';
        imageUpload.value = '';
    };
}

async function getGeminiResponse(userMessage, imgData = null) {
    const prompt = `
    You are ImgNodus AI, a highly intelligent AI assistant for "ImgNodus", a high-performance image hosting infrastructure.
    
    Product Details:
    - ImgNodus offers: Auto WebP conversion, Global Nodal CDN (200+ edges), Developer-first SDKs, and scalable storage.
    - Pricing: Free tier (100MB storage, 10GB bandwidth), Pro tier (₹1,999/month, 50GB storage, 1TB bandwidth).
    - Tone: Professional, technical, concise, and friendly.
    
    User Query: ${userMessage}
    
    Provide a helpful, short response. DO NOT include SDK code or code snippets unless the user explicitly asks for them. Keep it conversational.
    `;

    const parts = [{ text: prompt }];
    if (imgData) {
        parts.push({
            inline_data: {
                mime_type: imgData.mime,
                data: imgData.data
            }
        });
    }

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: parts }]
            })
        });

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    } catch (error) {
        console.error('Gemini Error:', error);
        return "I'm having trouble connecting to the nodal network. Please try again later.";
    }
}

function formatText(text) {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
}

function appendMessage(text, isUser = false, save = true, imgPreviewSrc = null) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isUser ? 'user' : 'bot'}`;
    
    if (imgPreviewSrc) {
        const img = document.createElement('img');
        img.src = imgPreviewSrc;
        img.style.width = '100%';
        img.style.borderRadius = '8px';
        img.style.marginBottom = '8px';
        msgDiv.appendChild(img);
    }

    const textContent = document.createElement('div');
    textContent.innerHTML = formatText(text);
    msgDiv.appendChild(textContent);

    chatBody.appendChild(msgDiv);
    chatBody.scrollTop = chatBody.scrollHeight;
    
    if (save) {
        chatHistory.push({ text, isUser, img: imgPreviewSrc });
        saveHistory();
    }
}

async function typeMessage(text, isUser = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isUser ? 'user' : 'bot'}`;
    
    const textContent = document.createElement('div');
    msgDiv.appendChild(textContent);
    chatBody.appendChild(msgDiv);
    
    let currentText = "";
    for (let i = 0; i < text.length; i++) {
        currentText += text[i];
        textContent.innerHTML = formatText(currentText);
        scrollToBottom();
        await new Promise(r => setTimeout(r, 15)); // typing speed
    }
}

async function handleSendMessage(overrideText = null) {
    const text = (typeof overrideText === 'string') ? overrideText : chatInput.value.trim();
    if (!text && !pendingImage) return;

    // Check Rate Limit
    const now = Date.now();
    while (messageTimestamps.length > 0 && now - messageTimestamps[0] > RATE_LIMIT_WINDOW) {
        messageTimestamps.shift();
    }

    if (messageTimestamps.length >= RATE_LIMIT_COUNT) {
        const limitMsg = document.createElement('div');
        limitMsg.className = 'rate-limit-card';
        limitMsg.innerText = "Please wait, we are processing your request. You are trying again and again. Please wait a minute.";
        chatBody.appendChild(limitMsg);
        scrollToBottom();
        setTimeout(() => { limitMsg.remove(); }, 5000);
        return;
    }

    messageTimestamps.push(now);

    const imgPreviewSrc = pendingImage ? `data:${pendingImage.mime};base64,${pendingImage.data}` : null;
    const currentPendingImg = pendingImage ? { ...pendingImage } : null;

    appendMessage(text || "Image shared", true, true, imgPreviewSrc);
    
    chatInput.value = '';
    pendingImage = null;
    imagePreviewContainer.style.display = 'none';
    imageUpload.value = '';

    const existingFaqs = document.querySelector('.faq-container:not(.disabled-faqs)');
    if (existingFaqs) {
        existingFaqs.classList.add('disabled-faqs');
        existingFaqs.style.opacity = '0.5';
        existingFaqs.style.pointerEvents = 'none';
    }

    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot typing-indicator';
    typingDiv.innerHTML = '<div style="display: flex; gap: 4px;"><span>.</span><span>.</span><span>.</span></div>';
    chatBody.appendChild(typingDiv);
    scrollToBottom();

    const botResponse = await getGeminiResponse(text || "Help me with this image", currentPendingImg);
    chatBody.removeChild(typingDiv);
    
    await typeMessage(botResponse, false);
    chatHistory.push({ text: botResponse, isUser: false });
    saveHistory();
    
    setTimeout(() => {
        showFaqOptions();
    }, 500);
}

function showFaqOptions() {
    // Remove ALL previous FAQ containers (both active and disabled)
    const oldContainers = document.querySelectorAll('.faq-container');
    oldContainers.forEach(f => f.remove());
    
    // Safety check - if chat window is closing or not found, don't render
    if (!chatBody || !chatWindow.classList.contains('active')) return;
    
    const faqs = [
        { icon: "cloud-upload", text: "How to Upload Images" },
        { icon: "settings-2", text: "Configure WebP Format" },
        { icon: "credit-card", text: "Pricing & Limits" },
        { icon: "key", text: "Generate API Keys" }
    ];
    
    const container = document.createElement('div');
    container.className = 'faq-container';
    
    faqs.forEach(faq => {
        const btn = document.createElement('button');
        btn.className = 'faq-btn';
        btn.innerHTML = `<i data-lucide="${faq.icon}" size="14"></i> ${faq.text}`;
        btn.onclick = (e) => {
            e.preventDefault();
            handleSendMessage(faq.text);
        };
        container.appendChild(btn);
    });
    
    chatBody.appendChild(container);
    if(window.lucide) lucide.createIcons();
    scrollToBottom();
}

sendBtn.addEventListener('click', handleSendMessage);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSendMessage();
});
