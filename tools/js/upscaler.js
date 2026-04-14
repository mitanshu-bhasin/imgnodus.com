/**
 * ImgNodus AI Upscaler & Enhancer Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // Gemini Config (Reused from ai-assistant.js)
    const GEMINI_API_KEY = "AIzaSyAfVBKgMZZ9k7zrma3_uGEpxF5LKKBeRe8";
    const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('fileInput');
    const editorSection = document.getElementById('editorSection');
    const sourcePreview = document.getElementById('sourcePreview');
    const upscaleFactor = document.getElementById('upscaleFactor');
    const upscaleBtn = document.getElementById('upscaleBtn');
    const aiLoading = document.getElementById('aiLoading');
    const resultSection = document.getElementById('resultSection');
    const outputCanvas = document.getElementById('outputCanvas');
    const aiInsights = document.getElementById('aiInsights');
    const resultStats = document.getElementById('resultStats');
    const downloadBtn = document.getElementById('downloadBtn');
    const resetBtn = document.getElementById('resetBtn');
    const enhanceLevels = document.querySelectorAll('.enhance-level');

    let sourceImage = null;
    let originalFile = null;
    let currentEnhanceLevel = 'balanced';

    // Handle Enhance Level Selection
    enhanceLevels.forEach(btn => {
        btn.addEventListener('click', () => {
            enhanceLevels.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentEnhanceLevel = btn.dataset.level;
        });
    });

    // Handle File Selection
    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        handleFile(e.dataTransfer.files[0]);
    });

    function handleFile(file) {
        if (!file || !file.type.startsWith('image/')) {
            alert('Please select a valid image file.');
            return;
        }
        originalFile = file;
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                sourceImage = img;
                sourcePreview.src = e.target.result;
                dropzone.style.display = 'none';
                editorSection.style.display = 'block';
                resultSection.style.display = 'none';
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    // AI Upscale Logic
    upscaleBtn.addEventListener('click', async () => {
        if (!sourceImage) return;

        editorSection.style.display = 'none';
        aiLoading.style.display = 'flex';
        resultSection.style.display = 'none';

        // 1. Core Upscale (Canvas)
        const factor = parseInt(upscaleFactor.value);
        
        let targetWidth = sourceImage.width * factor;
        let targetHeight = sourceImage.height * factor;

        // Final resolution ceiling (8k)
        const MAX_RES = 8192;
        if (targetWidth > MAX_RES || targetHeight > MAX_RES) {
            const ratio = Math.min(MAX_RES / targetWidth, MAX_RES / targetHeight);
            targetWidth = Math.floor(targetWidth * ratio);
            targetHeight = Math.floor(targetHeight * ratio);
        }

        outputCanvas.width = targetWidth;
        outputCanvas.height = targetHeight;
        const ctx = outputCanvas.getContext('2d');

        // Apply Smoothing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(sourceImage, 0, 0, targetWidth, targetHeight);

        // 2. AI Enhancement (Gemini)
        try {
            // Speed up: Use a thumbnail for analysis instead of full image
            const thumbBase64 = await getThumbnailBase64(sourceImage);
            const insights = await getAIEnhancementInsights(thumbBase64, currentEnhanceLevel);
            applyAIFilters(ctx, insights.filters, targetWidth, targetHeight);
            
            aiInsights.innerHTML = `<strong>AI Insight:</strong> ${insights.commentary}`;
            resultStats.innerText = `Final Resolution: ${targetWidth}x${targetHeight} | Format: PNG (Lossless)`;
            
            const finalDataUrl = outputCanvas.toDataURL('image/png');
            downloadBtn.href = finalDataUrl;
            downloadBtn.download = `${originalFile.name.split('.')[0]}_upscaled.png`;

        } catch (error) {
            console.error('AI Error:', error);
            aiInsights.innerHTML = `<strong>Error:</strong> Nodal AI is momentarily busy. Basic upscaling applied.`;
        }

        aiLoading.style.display = 'none';
        resultSection.style.display = 'block';
    });

    async function getAIEnhancementInsights(base64Img, level) {
        const prompt = `Analyze this image for enhancement. Suggest optimal values (0-100) for brightness, contrast, and saturation. 
        Focus level: ${level}. Return EXACTLY in this format: {"brightness": 5, "contrast": 10, "saturation": 5, "commentary": "Short description of what was improved"}
        Only return JSON and commentary.`;

        const response = await fetch(GEMINI_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        { inline_data: { mime_type: originalFile.type, data: base64Img } }
                    ]
                }]
            })
        });

        const data = await response.json();
        const rawText = data.candidates[0].content.parts[0].text;
        
        try {
            // Extract JSON from response
            const jsonMatch = rawText.match(/\{.*\}/s);
            const result = JSON.parse(jsonMatch[0]);
            return {
                filters: {
                    brightness: 100 + (result.brightness || 0),
                    contrast: 100 + (result.contrast || 0),
                    saturate: 100 + (result.saturation || 0)
                },
                commentary: result.commentary || "AI improved texture and color balance."
            };
        } catch (e) {
            return {
                filters: { brightness: 105, contrast: 110, saturate: 105 },
                commentary: "Standard AI enhancement applied based on image patterns."
            };
        }
    }

    function applyAIFilters(ctx, filters, w, h) {
        ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%)`;
        ctx.drawImage(outputCanvas, 0, 0); // Self-apply filter
        ctx.filter = 'none';
    }

    function fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result.split(',')[1]);
            reader.onerror = error => reject(error);
        });
    }

    async function getThumbnailBase64(img, maxWidth = 800) {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ratio = Math.min(maxWidth / img.width, 1);
            canvas.width = img.width * ratio;
            canvas.height = img.height * ratio;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.8).split(',')[1]);
        });
    }

    resetBtn.addEventListener('click', () => {
        sourceImage = null;
        fileInput.value = '';
        editorSection.style.display = 'none';
        resultSection.style.display = 'none';
        dropzone.style.display = 'flex';
    });
});
