/**
 * ImgNodus Advanced Editor (Fabric.js Core)
 */

document.addEventListener('DOMContentLoaded', () => {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('fileInput');
    const editorUI = document.getElementById('editorUI');
    const railBtns = document.querySelectorAll('.rail-btn[data-mode]');
    const overlayBtn = document.getElementById('overlayBtn');
    const overlayInput = document.getElementById('overlayInput');
    
    // Canvas & Fabric
    const canvas = new fabric.Canvas('mainCanvas', {
        preserveObjectStacking: true,
        stopContextMenu: true
    });

    let history = [];
    let historyStep = -1;
    let isSaving = false;

    // 1. Initial Image Load
    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
    
    async function handleFile(file) {
        if (!file || !file.type.startsWith('image/')) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            fabric.Image.fromURL(e.target.result, (img) => {
                // Set initial board scale
                const maxWidth = window.innerWidth * 0.7;
                const maxHeight = window.innerHeight * 0.7;
                let scale = 1;

                if (img.width > maxWidth || img.height > maxHeight) {
                    scale = Math.min(maxWidth / img.width, maxHeight / img.height);
                }

                canvas.setDimensions({ width: img.width * scale, height: img.height * scale });
                img.set({
                    scaleX: scale,
                    scaleY: scale,
                    selectable: false,
                    evented: false,
                    name: 'background'
                });
                
                canvas.clear();
                canvas.add(img);
                canvas.centerObject(img);
                
                dropzone.style.display = 'none';
                editorUI.style.display = 'block';
                saveState();
            });
        };
        reader.readAsDataURL(file);
    }

    // 2. Mode Switching
    railBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            railBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const mode = btn.dataset.mode;
            setMode(mode);
        });
    });

    function setMode(mode) {
        canvas.isDrawingMode = (mode === 'draw');
        document.getElementById('drawControls').style.display = (mode === 'draw') ? 'block' : 'none';
        
        if (mode === 'text') {
            const text = new fabric.IText('Double click to edit', {
                left: 100,
                top: 100,
                fontFamily: 'Inter',
                fontSize: 40,
                fill: '#5630ff'
            });
            canvas.add(text);
            canvas.setActiveObject(text);
            switchBackToSelect();
        }

        if (mode === 'shape') {
            const rect = new fabric.Rect({
                left: 100,
                top: 100,
                fill: '#5630ff22',
                stroke: '#5630ff',
                strokeWidth: 2,
                width: 150,
                height: 100
            });
            canvas.add(rect);
            canvas.setActiveObject(rect);
            switchBackToSelect();
        }
    }

    function switchBackToSelect() {
        railBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === 'select'));
    }

    // Brush Settings
    const brushSize = document.getElementById('brushSize');
    const brushColor = document.getElementById('brushColor');
    
    brushSize.addEventListener('input', () => {
        canvas.freeDrawingBrush.width = parseInt(brushSize.value);
        document.getElementById('brushSizeVal').innerText = `${brushSize.value}px`;
    });
    
    brushColor.addEventListener('input', () => {
        canvas.freeDrawingBrush.color = brushColor.value;
    });

    // 3. Add Image Overlay
    overlayBtn.addEventListener('click', () => overlayInput.click());
    overlayInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (f) => {
            fabric.Image.fromURL(f.target.result, (img) => {
                img.scaleToWidth(200);
                canvas.add(img);
                canvas.centerObject(img);
                canvas.setActiveObject(img);
                saveState();
            });
        };
        reader.readAsDataURL(file);
    });

    // 4. Action Buttons
    document.getElementById('deleteBtn').addEventListener('click', () => {
        const activeObjects = canvas.getActiveObjects();
        canvas.discardActiveObject();
        if (activeObjects.length) {
            canvas.remove(...activeObjects);
            saveState();
        }
    });

    document.getElementById('undoBtn').addEventListener('click', () => loadState(historyStep - 1));
    document.getElementById('redoBtn').addEventListener('click', () => loadState(historyStep + 1));
    document.getElementById('clearBtn').addEventListener('click', () => {
        canvas.getObjects().forEach(obj => {
            if (obj.name !== 'background') canvas.remove(obj);
        });
        saveState();
    });

    // 5. Global Filters (Applied to Background)
    const filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            filterBtns.forEach(b => b.classList.toggle('active', b === btn));
            applyGlobalFilter(filter);
        });
    });

    function applyGlobalFilter(filterType) {
        const bg = canvas.getObjects().find(o => o.name === 'background');
        if (!bg) return;

        bg.filters = [];
        switch(filterType) {
            case 'grayscale': bg.filters.push(new fabric.Image.filters.Grayscale()); break;
            case 'sepia': bg.filters.push(new fabric.Image.filters.Sepia()); break;
            case 'vintage': bg.filters.push(new fabric.Image.filters.Vintage()); break;
        }
        bg.applyFilters();
        canvas.renderAll();
        saveState();
    }

    // 6. History Management
    function saveState() {
        if (isSaving) return;
        const json = JSON.stringify(canvas.toDatalessJSON(['name']));
        
        history = history.slice(0, historyStep + 1);
        history.push(json);
        historyStep++;

        if (history.length > 30) {
            history.shift();
            historyStep--;
        }
    }

    function loadState(step) {
        if (step < 0 || step >= history.length) return;
        isSaving = true;
        
        canvas.loadFromJSON(history[step], () => {
            canvas.renderAll();
            historyStep = step;
            isSaving = false;
        });
    }

    canvas.on('object:modified', saveState);
    canvas.on('object:added', (e) => { if (!isSaving) saveState(); });

    // 7. Export
    document.getElementById('downloadBtn').addEventListener('click', () => {
        const dataURL = canvas.toDataURL({
            format: 'png',
            quality: 1
        });
        const link = document.createElement('a');
        link.download = `imgnodus_${Date.now()}.png`;
        link.href = dataURL;
        link.click();
    });

    // Shortcuts
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Delete' || e.key === 'Backspace') {
            if (canvas.getActiveObject() && !canvas.getActiveObject().isEditing) {
                canvas.remove(...canvas.getActiveObjects());
                canvas.discardActiveObject();
                saveState();
            }
        }
    });
});
