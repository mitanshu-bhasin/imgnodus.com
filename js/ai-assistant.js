const API_KEY = (window.env && window.env.GEMINI_API_KEY) || "AIzaSyAfVBKgMZZ9k7zrma3_uGEpxF5LKKBeRe8";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

const askBtn = document.getElementById('askBtn');
const chatWindow = document.getElementById('chatWindow');
const closeChat = document.getElementById('closeChat');
const chatBody = document.getElementById('chatBody');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');

let chatHistory = JSON.parse(localStorage.getItem('imgnodus_chat_history')) || [];
let isFirstOpen = true;

function scrollToBottom() {
    setTimeout(() => {
        chatBody.scrollTop = chatBody.scrollHeight;
    }, 10);
}

function initChat() {
    chatBody.innerHTML = '';
    
    if (chatHistory.length > 0) {
        chatHistory.forEach(msg => {
            appendMessage(msg.text, msg.isUser, false);
        });
        showFaqOptions();
        scrollToBottom();
    }
}
initChat();

// Event Delegation for both opening and closing to handle potential Lucide element replacement
document.addEventListener('click', (e) => {
    // Open/Toggle
    if (e.target.closest('#askBtn')) {
        const isOpen = chatWindow.style.display === 'flex';
        chatWindow.style.display = isOpen ? 'none' : 'flex';
        
        if (!isOpen && chatHistory.length === 0 && isFirstOpen) {
            isFirstOpen = false;
            (async () => {
                const greeting = "Hi, I'm IR. I can help answer queries about image infrastructure and optimize your asset workflows. What can I do for you today?";
                await typeMessage(greeting, false);
                chatHistory.push({ text: greeting, isUser: false });
                saveHistory();
                showFaqOptions();
            })();
        }
    }
    
    // Close
    if (e.target.closest('#closeChat')) {
        chatWindow.style.display = 'none';
    }
});

function saveHistory() {
    localStorage.setItem('imgnodus_chat_history', JSON.stringify(chatHistory));
}

async function getGeminiResponse(userMessage) {
    const prompt = `
    You are IR, a highly intelligent AI assistant for "ImgNodus", a high-performance image hosting infrastructure.
    
    Product Details:
    - ImgNodus offers: Auto WebP conversion, Global Nodal CDN (200+ edges), Developer-first SDKs, and scalable storage.
    - Pricing: Free tier (100MB storage, 10GB bandwidth), Pro tier (₹1,999/month, 50GB storage, 1TB bandwidth).
    - Tone: Professional, technical, concise, and friendly.
    
    User Query: ${userMessage}
    
    Provide a helpful, short response. DO NOT include SDK code or code snippets unless the user explicitly asks for them. Keep it conversational.
    `;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    } catch (error) {
        console.error('Gemini Error:', error);
        return "I'm having trouble connecting to the network. Please try again later.";
    }
}

function formatText(text) {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
}

function appendMessage(text, isUser = false, save = true) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isUser ? 'user' : 'bot'}`;
    
    if (!isUser) {
        const textContent = document.createElement('div');
        textContent.innerHTML = formatText(text);
        msgDiv.appendChild(textContent);
    } else {
        msgDiv.innerHTML = formatText(text);
    }

    chatBody.appendChild(msgDiv);
    chatBody.scrollTop = chatBody.scrollHeight;
    
    if (save) {
        chatHistory.push({ text, isUser });
        saveHistory();
    }
}

async function typeMessage(text, isUser = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isUser ? 'user' : 'bot'}`;
    
    const textContent = document.createElement('div');
    if (!isUser) {
        msgDiv.appendChild(textContent);
    } else {
        msgDiv.innerHTML = "";
    }
    
    chatBody.appendChild(msgDiv);
    
    let currentText = "";
    for (let i = 0; i < text.length; i++) {
        currentText += text[i];
        if (!isUser) {
            textContent.innerHTML = formatText(currentText);
        } else {
            msgDiv.innerHTML = formatText(currentText);
        }
        scrollToBottom();
        await new Promise(r => setTimeout(r, 15)); // typing speed
    }
}

function showFaqOptions() {
    if (document.querySelector('.faq-container:not(.disabled-faqs)')) return;
    
    const faqs = [
        { icon: "cloud-upload", text: "How to Upload Images" },
        { icon: "settings-2", text: "Configure WebP Format" },
        { icon: "credit-card", text: "Pricing & Limits" },
        { icon: "key", text: "Generate API Keys" },
        { icon: "message-circle", text: "Other" }
    ];
    
    const container = document.createElement('div');
    container.className = 'faq-container';
    
    faqs.forEach(faq => {
        const btn = document.createElement('button');
        btn.className = 'faq-btn';
        btn.innerHTML = `<i data-lucide="${faq.icon}" size="14"></i> ${faq.text}`;
        btn.onclick = () => {
            chatInput.value = faq.text;
            handleSendMessage();
        };
        container.appendChild(btn);
    });
    
    chatBody.appendChild(container);
    if(window.lucide) lucide.createIcons();
    chatBody.scrollTop = chatBody.scrollHeight;
}

async function handleSendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    appendMessage(text, true);
    chatInput.value = '';

    const existingFaqs = document.querySelector('.faq-container:not(.disabled-faqs)');
    if (existingFaqs) {
        existingFaqs.classList.add('disabled-faqs');
    }

    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot typing-indicator';
    typingDiv.innerHTML = '<div><span></span><span></span><span></span></div>';
    chatBody.appendChild(typingDiv);
    chatBody.scrollTop = chatBody.scrollHeight;

    const botResponse = await getGeminiResponse(text);
    chatBody.removeChild(typingDiv);
    
    await typeMessage(botResponse, false);
    chatHistory.push({ text: botResponse, isUser: false });
    saveHistory();
    
    showFaqOptions();
}

sendBtn.addEventListener('click', handleSendMessage);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSendMessage();
});
