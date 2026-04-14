/**
 * ImgNodus EXIF Viewer Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('fileInput');
    const editorSection = document.getElementById('editorSection');
    const sourcePreview = document.getElementById('sourcePreview');
    const exifContent = document.getElementById('exifContent');
    const resetBtn = document.getElementById('resetBtn');

    // Handle File Selection
    dropzone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        handleFile(e.dataTransfer.files[0]);
    });

    function handleFile(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            sourcePreview.src = e.target.result;
            dropzone.style.display = 'none';
            editorSection.style.display = 'block';
            
            // Extract EXIF
            EXIF.getData(file, function() {
                const allData = EXIF.getAllTags(this);
                renderExifData(allData, file);
            });
        };
        reader.readAsDataURL(file);
    }

    function renderExifData(data, file) {
        exifContent.innerHTML = '';
        
        const sections = {
            'File Info': {
                'Filename': file.name,
                'File Size': formatBytes(file.size),
                'File Type': file.type,
                'Last Modified': new Date(file.lastModified).toLocaleString()
            },
            'Camera System': {
                'Make': data.Make || 'Unknown',
                'Model': data.Model || 'Unknown',
                'Software': data.Software || 'None',
                'Lens Model': data.LensModel || 'Internal'
            },
            'Photography Stats': {
                'Exposure Time': data.ExposureTime ? `1/${1/data.ExposureTime}s` : 'N/A',
                'F-Number': data.FNumber ? `f/${data.FNumber}` : 'N/A',
                'ISO Speed': data.ISOSpeedRatings || 'N/A',
                'Focal Length': data.FocalLength ? `${data.FocalLength}mm` : 'N/A',
                'Flash': data.Flash || 'No Flash Info'
            },
            'GPS Coordinates': {
                'Latitude': data.GPSLatitude ? formatGPS(data.GPSLatitude, data.GPSLatitudeRef) : 'Not Embedded',
                'Longitude': data.GPSLongitude ? formatGPS(data.GPSLongitude, data.GPSLongitudeRef) : 'Not Embedded',
                'Altitude': data.GPSAltitude ? `${data.GPSAltitude}m` : 'N/A'
            }
        };

        for (const [title, tags] of Object.entries(sections)) {
            const card = document.createElement('div');
            card.className = 'exif-table-card';
            card.style.marginBottom = '1.5rem';

            let tableHtml = `
                <div class="exif-table-header">${title}</div>
                <table class="exif-table">
            `;

            for (const [key, val] of Object.entries(tags)) {
                tableHtml += `
                    <tr>
                        <td class="exif-key">${key}</td>
                        <td class="exif-val">${val}</td>
                    </tr>
                `;
            }

            tableHtml += '</table>';
            card.innerHTML = tableHtml;
            exifContent.appendChild(card);
        }
    }

    function formatGPS(coords, ref) {
        if (!coords) return 'N/A';
        const d = coords[0].numerator / coords[0].denominator;
        const m = coords[1].numerator / coords[1].denominator;
        const s = coords[2].numerator / coords[2].denominator;
        return `${d.toFixed(0)}° ${m.toFixed(0)}' ${s.toFixed(2)}" ${ref}`;
    }

    function formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    resetBtn.addEventListener('click', () => {
        fileInput.value = '';
        editorSection.style.display = 'none';
        dropzone.style.display = 'flex';
    });
});
