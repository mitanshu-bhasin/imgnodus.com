/**
 * ImgNodus Image Compressor Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('fileInput');
    const editorSection = document.getElementById('editorSection');
    const compressedPreview = document.getElementById('compressedPreview');
    const qualitySlider = document.getElementById('qualitySlider');
    const qualityLabel = document.getElementById('qualityLabel');
    const originalSizeText = document.getElementById('originalSize');
    const compressedSizeText = document.getElementById('compressedSize');
    const resetBtn = document.getElementById('resetBtn');
    const downloadBtn = document.getElementById('downloadBtn');

    let sourceImage = null;
    let originalBlob = null;
    let fileName = '';
    let fileType = '';

    // Handle File Selection
    dropzone.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        handleFile(e.target.files[0]);
    });

    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('dragover');
    });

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

        originalBlob = file;
        fileName = file.name.split('.').slice(0, -1).join('.');
        fileType = file.type;
        originalSizeText.innerText = `Original: ${formatBytes(file.size)}`;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                sourceImage = img;
                dropzone.style.display = 'none';
                editorSection.style.display = 'block';
                compressImage();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    // Quality Slider Interaction
    qualitySlider.addEventListener('input', () => {
        qualityLabel.innerText = `${qualitySlider.value}%`;
        compressImage(); // Real-time compression
    });

    function compressImage() {
        if (!sourceImage) return;

        compressedSizeText.innerText = 'Processing...';
        
        // Use a small timeout to let the UI update the "Processing" state
        setTimeout(() => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            // Limit max dimensions for the browser-based compressor to prevent crashes
            const MAX_DIM = 4096;
            let width = sourceImage.width;
            let height = sourceImage.height;
            
            if (width > MAX_DIM || height > MAX_DIM) {
                const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
                width *= ratio;
                height *= ratio;
            }

            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(sourceImage, 0, 0, width, height);

            const quality = qualitySlider.value / 100;
            
            // For effective compression, we prefer WebP or JPEG
            // If original is PNG, we'll try to compress as WebP/JPEG if user wants size reduction
            let outputType = fileType;
            if (fileType === 'image/png') outputType = 'image/jpeg';
            if (fileType === 'image/gif') outputType = 'image/png';
            
            canvas.toBlob((blob) => {
                if (!blob) return;
                const url = URL.createObjectURL(blob);
                compressedPreview.src = url;
                
                const savings = Math.round((1 - blob.size / originalBlob.size) * 100);
                const savingsText = savings > 0 ? ` (${savings}% smaller)` : '';
                compressedSizeText.innerText = `Compressed: ${formatBytes(blob.size)}${savingsText}`;
                
                downloadBtn.href = url;
                const ext = outputType.split('/')[1];
                downloadBtn.download = `${fileName}_optimized.${ext}`;
            }, outputType, quality);
        }, 10);
    }

    resetBtn.addEventListener('click', () => {
        sourceImage = null;
        fileInput.value = '';
        editorSection.style.display = 'none';
        dropzone.style.display = 'flex';
    });

    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }
});
