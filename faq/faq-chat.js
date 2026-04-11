const API_KEY = (window.env && window.env.GEMINI_API_KEY) || "AIzaSyCA36DOoQGv51JCrEkIbVxXtaw6WkN_4GY";
// Use the standard API endpoint
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:generateContent?key=${API_KEY}`;

let faqContext = [];
let docsContext = "ImgNodus provides developer-friendly APIs, Node.js SDKs, WebP optimization, auto-CDN, scale capacity of up to 1TB bandwidth, 50GB space on Pro tier, and is completely free up to 10GB bandwidth. See API.md or docs.html for full info. Explyra is the parent company.";

// Load Context
async function loadContext() {
    try {
        const response = await fetch('faq-data.json');
        const data = await response.json();
        faqContext = data.faqs;
    } catch (e) {
        console.error("Failed to load FAQ context", e);
    }
}
loadContext();

// UI Elements
const homeView = document.getElementById('homeView');
const resultView = document.getElementById('resultView');
const mainSearchInput = document.getElementById('mainSearchInput');
const mainSearchBtn = document.getElementById('mainSearchBtn');
const bottomSearchInput = document.getElementById('bottomSearchInput');
const bottomSearchBtn = document.getElementById('bottomSearchBtn');
const queryDisplay = document.getElementById('queryDisplay');
const loader = document.getElementById('loader');
const responseBox = document.getElementById('responseBox');
const relatedResourcesBox = document.getElementById('relatedResourcesBox');
const feedbackArea = document.getElementById('feedbackArea');
const followUpParams = document.getElementById('followUpParams');

// Navigation / Submission
function submitQuery(text) {
    if(!text) return;
    
    // Switch Views
    homeView.style.display = 'none';
    resultView.style.display = 'flex';
    
    // Reset State
    queryDisplay.innerText = text;
    responseBox.innerHTML = '';
    relatedResourcesBox.innerHTML = '';
    feedbackArea.style.display = 'none';
    followUpParams.style.display = 'none';
    loader.style.display = 'block';

    // Clear inputs
    mainSearchInput.value = '';
    bottomSearchInput.value = '';

    callGeminiAI(text);
}

// Format basic markdown to HTML
function formatMarkdown(text) {
    let html = text;
    // bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // headers
    html = html.replace(/### (.*?)\n/g, '<h3>$1</h3>');
    html = html.replace(/## (.*?)\n/g, '<h2>$1</h2>');
    // newlines
    html = html.replace(/\n\n/g, '<br><br>');
    html = html.replace(/\n/g, '<br>');
    return html;
}

// Fetch from Gemini via REST
async function callGeminiAI(userQuery) {
    const stringifiedFaqs = JSON.stringify(faqContext);
    const prompt = `
You are ImgNodus AI Assistant. Provide helpful, conversational answers about ImgNodus based ONLY on the provided context.
If the query is just a greeting, say hello and offer help.

Context Docs:
${docsContext}

Context FAQs:
${stringifiedFaqs}

User Query: ${userQuery}

You must return ONLY a JSON object with this exact structure (no markdown wrapper, no backticks, just raw JSON):
{
    "answer": "Your detailed answer here using markdown structure (e.g. **bold**, paragraphs). Make it conversational like Google Cloud AI.",
    "related_faq_ids": [array of up to 4 integer FAQ IDs that are most relevant to the query]
}
`;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.2
                }
            })
        });

        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message || "API Error");
        }
        
        let botText = data.candidates[0].content.parts[0].text;
        
        // Clean JSON formatting if Gemini included markdown blocks
        botText = botText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(botText);
        
        loader.style.display = 'none';
        
        // Render Answer
        responseBox.innerHTML = formatMarkdown(parsed.answer);
        
        // Render Related FAQs
        if (parsed.related_faq_ids && parsed.related_faq_ids.length > 0) {
            parsed.related_faq_ids.forEach(id => {
                // Find FAQ question
                const faq = faqContext[id - 1]; // id is 1-indexed
                if (faq) {
                    const card = document.createElement('a');
                    card.href = `faq-${id}.html`;
                    card.className = 'resource-card';
                    card.innerHTML = `
                        <h4>FAQ ${id}: ${faq.q}</h4>
                        <p>${faq.a.substring(0, 80)}...</p>
                        <div class="resource-source">
                            <i data-lucide="book-open" size="14"></i>
                            ImgNodus Support
                        </div>
                    `;
                    relatedResourcesBox.appendChild(card);
                }
            });
            lucide.createIcons();
        } else {
            relatedResourcesBox.innerHTML = '<p style="font-size: 0.9rem; color: #80868b;">No specific FAQs directly matched, but I hope the answer helped!</p>';
        }

        // Show feedback items
        feedbackArea.style.display = 'flex';
        followUpParams.style.display = 'flex';

    } catch (error) {
        console.error('Gemini Error:', error);
        loader.style.display = 'none';
        responseBox.innerHTML = '<p style="color: #d93025;">Sorry, I am having trouble connecting to the network right now. Please verify your internet connection or try again later.</p>';
    }
}

// Event Listeners
mainSearchBtn.addEventListener('click', () => submitQuery(mainSearchInput.value.trim()));
mainSearchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitQuery(mainSearchInput.value.trim());
    }
});

bottomSearchBtn.addEventListener('click', () => submitQuery(bottomSearchInput.value.trim()));
bottomSearchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        submitQuery(bottomSearchInput.value.trim());
    }
});
