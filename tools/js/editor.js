/**
 * ImgNodus Advanced Editor Logic
 * Performance-first image processing with CSS/Canvas hybrid approach
 */

document.addEventListener('DOMContentLoaded', () => {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('fileInput');
    const editorUI = document.getElementById('editorUI');
    const canvas = document.getElementById('mainCanvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    
    // Controls
    const brightnessInput = document.getElementById('brightnessInput');
    const contrastInput = document.getElementById('contrastInput');
    const saturationInput = document.getElementById('saturationInput');
    const blurInput = document.getElementById('blurInput');
    const filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
    
    // Transforms
    const rotateLBtn = document.getElementById('rotateLeft');
    const rotateRBtn = document.getElementById('rotateRight');
    const flipHBtn = document.getElementById('flipH');
    const flipVBtn = document.getElementById('flipV');
    
    // Actions
    const downloadBtn = document.getElementById('downloadBtn');
    const resetBtn = document.getElementById('resetEditor');
    const undoBtn = document.getElementById('undoBtn');
    const redoBtn = document.getElementById('redoBtn');

    let sourceImage = null;
    let fileName = 'edited_image';
    let history = [];
    let historyStep = -1;
    let currentTransform = { rotate: 0, flipH: 1, flipV: 1, zoom: 1 };
    let currentPreset = 'none';

    // 1. File Upload
    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
    
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        handleFile(e.dataTransfer.files[0]);
    });

    async function handleFile(file) {
        if (!file || !file.type.startsWith('image/')) return;
        
        fileName = file.name.split('.')[0];
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                sourceImage = img;
                dropzone.style.display = 'none';
                editorUI.style.display = 'block';
                initCanvas();
                saveState(); // Initial state
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    function initCanvas() {
        if (!sourceImage) return;
        
        canvas.width = sourceImage.width;
        canvas.height = sourceImage.height;
        ctx.drawImage(sourceImage, 0, 0);
        
        updateImageInfo();
        applyAll();
    }

    // 2. Filter & Adjustment Logic
    function applyAll() {
        if (!sourceImage) return;

        const b = brightnessInput.value;
        const c = contrastInput.value;
        const s = saturationInput.value;
        const blur = blurInput.value;

        // Apply visual styling through CSS filters for performance
        let filterString = `brightness(${b}%) contrast(${c}%) saturate(${s}%) blur(${blur}px)`;
        
        // Add Presets
        switch(currentPreset) {
            case 'grayscale': filterString += ' grayscale(100%)'; break;
            case 'sepia': filterString += ' sepia(100%)'; break;
            case 'invert': filterString += ' invert(100%)'; break;
            case 'dramatic': filterString += ' contrast(150%) brightness(90%) saturate(120%)'; break;
            case 'cool': filterString += ' hue-rotate(180deg) saturate(110%)'; break;
            case 'warm': filterString += ' sepia(30%) saturate(140%) contrast(110%)'; break;
            case 'nodes': filterString += ' contrast(180%) brightness(100%) saturate(0%)'; break;
        }

        canvas.style.filter = filterString;
        
        // Apply Transforms
        canvas.style.transform = `
            rotate(${currentTransform.rotate}deg) 
            scale(${currentTransform.flipH * currentTransform.zoom}, ${currentTransform.flipV * currentTransform.zoom})
        `;

        // Update labels
        document.getElementById('brightnessVal').innerText = `${b}%`;
        document.getElementById('contrastVal').innerText = `${c}%`;
        document.getElementById('saturationVal').innerText = `${s}%`;
        document.getElementById('blurVal').innerText = `${blur}px`;
    }

    // Input Events
    [brightnessInput, contrastInput, saturationInput, blurInput].forEach(el => {
        el.addEventListener('input', applyAll);
        el.addEventListener('change', saveState); // Save when finish dragging
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentPreset = btn.dataset.filter;
            applyAll();
            saveState();
        });
    });

    // 3. Transformations
    rotateRBtn.addEventListener('click', () => { currentTransform.rotate += 90; applyAll(); saveState(); });
    rotateLBtn.addEventListener('click', () => { currentTransform.rotate -= 90; applyAll(); saveState(); });
    flipHBtn.addEventListener('click', () => { currentTransform.flipH *= -1; applyAll(); saveState(); });
    flipVBtn.addEventListener('click', () => { currentTransform.flipV *= -1; applyAll(); saveState(); });

    // 4. History (Undo / Redo)
    function saveState() {
        const state = {
            brightness: brightnessInput.value,
            contrast: contrastInput.value,
            saturation: saturationInput.value,
            blur: blurInput.value,
            preset: currentPreset,
            transform: { ...currentTransform }
        };
        
        // Truncate history if we were in the middle of it
        history = history.slice(0, historyStep + 1);
        history.push(state);
        historyStep++;
        
        // Limit history
        if (history.length > 20) {
            history.shift();
            historyStep--;
        }
    }

    function loadState(step) {
        if (step < 0 || step >= history.length) return;
        const s = history[step];
        
        brightnessInput.value = s.brightness;
        contrastInput.value = s.contrast;
        saturationInput.value = s.saturation;
        blurInput.value = s.blur;
        currentPreset = s.preset;
        currentTransform = { ...s.transform };
        
        // Update UI
        filterBtns.forEach(b => {
            b.classList.toggle('active', b.dataset.filter === currentPreset);
        });
        
        applyAll();
        historyStep = step;
    }

    undoBtn.addEventListener('click', () => loadState(historyStep - 1));
    redoBtn.addEventListener('click', () => loadState(historyStep + 1));

    // 5. Export
    downloadBtn.addEventListener('click', () => {
        if (!sourceImage) return;

        // For export, we must "bake" the CSS filters and transforms into a new canvas
        const exportCanvas = document.createElement('canvas');
        const exportCtx = exportCanvas.getContext('2d');
        
        // Calculate new bounds for rotation
        const angleRad = (currentTransform.rotate % 360) * Math.PI / 180;
        const absCos = Math.abs(Math.cos(angleRad));
        const absSin = Math.abs(Math.sin(angleRad));
        
        const newW = sourceImage.width * absCos + sourceImage.height * absSin;
        const newH = sourceImage.width * absSin + sourceImage.height * absCos;
        
        exportCanvas.width = newW;
        exportCanvas.height = newH;
        
        // Apply Filters to context
        exportCtx.filter = canvas.style.filter;
        
        // Apply Global Transform
        exportCtx.translate(newW / 2, newH / 2);
        exportCtx.rotate(angleRad);
        exportCtx.scale(currentTransform.flipH, currentTransform.flipV);
        
        exportCtx.drawImage(sourceImage, -sourceImage.width / 2, -sourceImage.height / 2);
        
        const link = document.createElement('a');
        link.download = `${fileName}_edit.png`;
        link.href = exportCanvas.toDataURL('image/png', 1.0);
        link.click();
    });

    resetBtn.addEventListener('click', () => {
        brightnessInput.value = 100;
        contrastInput.value = 100;
        saturationInput.value = 100;
        blurInput.value = 0;
        currentPreset = 'none';
        currentTransform = { rotate: 0, flipH: 1, flipV: 1, zoom: 1 };
        applyAll();
        saveState();
    });

    function updateImageInfo() {
        const info = document.getElementById('imageInfo');
        const ratio = (sourceImage.width / sourceImage.height).toFixed(2);
        info.innerHTML = `
            Dimensions: ${sourceImage.width} x ${sourceImage.height}<br>
            Format: Image/PNG<br>
            Aspect Ratio: ${ratio}
        `;
    }

    // Zoom Helpers
    document.getElementById('zoomIn').addEventListener('click', () => { currentTransform.zoom *= 1.2; applyAll(); });
    document.getElementById('zoomOut').addEventListener('click', () => { currentTransform.zoom /= 1.2; applyAll(); });
});
