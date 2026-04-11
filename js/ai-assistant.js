const API_KEY = "AIzaSyCA36DOoQGv51JCrEkIbVxXtaw6WkN_4GY";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

const askBtn = document.getElementById('askBtn');
const chatWindow = document.getElementById('chatWindow');
const closeChat = document.getElementById('closeChat');
const chatBody = document.getElementById('chatBody');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');

// Toggle Chat
askBtn.addEventListener('click', () => {
    chatWindow.style.display = chatWindow.style.display === 'flex' ? 'none' : 'flex';
});

closeChat.addEventListener('click', () => {
    chatWindow.style.display = 'none';
});

async function getGeminiResponse(userMessage) {
    const prompt = `
    You are IR Assistant, a helpful AI expert for "Imagerazor", an image hosting and infrastructure platform for developers.
    
    Context:
    - Imagerazor offers: Auto WebP conversion, Global CDN (200+ edges), Developer-first SDKs, and scalable storage.
    - Pricing: Free tier (100MB storage, 10GB bandwidth), Pro tier (₹1,999/month, 50GB storage, 1TB bandwidth).
    - Tone: Professional, technical, concise, and futuristic.
    
    User Query: ${userMessage}
    
    Provide a helpful, short response. If technical, provide code snippets if applicable.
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
        return "I'm having trouble connecting to the neural link. Please try again in secondary relay.";
    }
}

function appendMessage(text, isUser = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isUser ? 'user' : 'bot'}`;
    msgDiv.innerText = text;
    chatBody.appendChild(msgDiv);
    chatBody.scrollTop = chatBody.scrollHeight;
}

async function handleSendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    appendMessage(text, true);
    chatInput.value = '';

    // Typing indicator
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot';
    typingDiv.innerText = 'Analyzing...';
    chatBody.appendChild(typingDiv);

    const botResponse = await getGeminiResponse(text);
    chatBody.removeChild(typingDiv);
    appendMessage(botResponse);
}

sendBtn.addEventListener('click', handleSendMessage);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSendMessage();
});
