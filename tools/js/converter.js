/**
 * ImgNodus Format Converter Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('fileInput');
    const editorSection = document.getElementById('editorSection');
    const sourcePreview = document.getElementById('sourcePreview');
    const targetFormat = document.getElementById('targetFormat');
    const qualitySlider = document.getElementById('qualitySlider');
    const qualityValue = document.getElementById('qualityValue');
    const qualityGroup = document.getElementById('qualityGroup');
    const convertBtn = document.getElementById('convertBtn');
    const resetBtn = document.getElementById('resetBtn');
    const resultSection = document.getElementById('resultSection');
    const resultInfo = document.getElementById('resultInfo');
    const downloadBtn = document.getElementById('downloadBtn');

    let sourceImage = null;
    let sourceFileName = '';

    // Quality slider visibility
    targetFormat.addEventListener('change', () => {
        const format = targetFormat.value;
        qualityGroup.style.display = (format === 'jpeg' || format === 'webp') ? 'block' : 'none';
    });

    qualitySlider.addEventListener('input', () => {
        qualityValue.innerText = qualitySlider.value;
    });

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

    async function handleFile(file) {
        if (!file) return;

        let workingFile = file;

        // Handle HEIC/HEIF
        if (file.name.toLowerCase().endsWith('.heic') || file.name.toLowerCase().endsWith('.heif')) {
            try {
                dropzone.innerHTML = '<i data-lucide="loader-2" class="loader-spin" size="48"></i><h3>Converting HEIC...</h3>';
                if (window.lucide) window.lucide.createIcons();
                
                const convertedBlob = await heic2any({
                    blob: file,
                    toType: "image/jpeg",
                    quality: 0.8
                });
                
                workingFile = Array.isArray(convertedBlob) ? convertedBlob[0] : convertedBlob;
            } catch (err) {
                console.error("HEIC conversion failed:", err);
                alert("Failed to process HEIC file. Please try a standard image format.");
                resetBtn.click();
                return;
            }
        }

        if (!workingFile.type.startsWith('image/') && !workingFile.name.endsWith('.svg')) {
            alert('Please select a valid image file.');
            return;
        }

        sourceFileName = file.name.split('.').slice(0, -1).join('.');
        const reader = new FileReader();

        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                sourceImage = img;
                sourcePreview.src = e.target.result;
                dropzone.style.display = 'none';
                editorSection.style.display = 'block';
                resultSection.style.display = 'none';
                
                // Reset dropzone text for next time
                dropzone.innerHTML = `
                    <i data-lucide="upload-cloud" class="dropzone-icon"></i>
                    <h3>Click or drag & drop image</h3>
                    <p>Supports JPG, PNG, WebP, HEIC, AVIF, SVG, GIF, BMP (Max 20MB)</p>
                `;
                if (window.lucide) window.lucide.createIcons();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(workingFile);
    }

    // Reset
    resetBtn.addEventListener('click', () => {
        sourceImage = null;
        fileInput.value = '';
        editorSection.style.display = 'none';
        resultSection.style.display = 'none';
        dropzone.style.display = 'flex';
    });

    // Conversion Logic
    convertBtn.addEventListener('click', () => {
        if (!sourceImage) return;

        convertBtn.disabled = true;
        convertBtn.innerHTML = '<i data-lucide="loader-2" class="loader-spin" size="18"></i> Converting...';
        if (window.lucide) window.lucide.createIcons();

        setTimeout(() => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const format = targetFormat.value;
            const quality = qualitySlider.value / 100;

            // Dimension capping for stability
            const MAX_DIM = 8192;
            let width = sourceImage.width;
            let height = sourceImage.height;

            if (format === 'ico') {
                width = 32;
                height = 32;
            } else if (width > MAX_DIM || height > MAX_DIM) {
                const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
                width *= ratio;
                height *= ratio;
            }

            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(sourceImage, 0, 0, width, height);

            const mimeType = format === 'ico' ? 'image/png' : `image/${format}`;
            const outputExt = format === 'jpeg' ? 'jpg' : format;

            canvas.toBlob((blob) => {
                if (!blob) {
                    convertBtn.disabled = false;
                    convertBtn.innerHTML = '<i data-lucide="refresh-cw" size="18"></i> Convert Now';
                    if (window.lucide) window.lucide.createIcons();
                    return;
                }
                const url = URL.createObjectURL(blob);
                resultSection.style.display = 'block';
                resultInfo.innerText = `${format.toUpperCase()} | Size: ${formatBytes(blob.size)}`;
                downloadBtn.href = url;
                downloadBtn.download = `${sourceFileName}_converted.${outputExt}`;
                
                convertBtn.disabled = false;
                convertBtn.innerHTML = '<i data-lucide="refresh-cw" size="18"></i> Convert Now';
                if (window.lucide) window.lucide.createIcons();

                resultSection.scrollIntoView({ behavior: 'smooth' });
            }, mimeType, quality);
        }, 50);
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
