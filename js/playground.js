document.addEventListener('DOMContentLoaded', () => {
    const runBtn = document.getElementById('runDemo');
    const demoResult = document.querySelector('.demo-placeholder');
    const comparisonView = document.getElementById('comparisonView');
    const responseStatus = document.getElementById('responseStatus');
    const compSlider = document.getElementById('compSlider');
    const afterImg = id('afterImg');
    const beforeImg = id('beforeImg');

    function id(str) { return document.getElementById(str); }

    if (runBtn) {
        runBtn.addEventListener('click', async () => {
            // Loading State
            runBtn.disabled = true;
            runBtn.innerHTML = '<i data-lucide="loader" class="spin"></i> Processing...';
            lucide.createIcons();

            // Simulate Network Delay
            await new Promise(resolve => setTimeout(resolve, 1500));

            // Success State
            runBtn.disabled = false;
            runBtn.innerHTML = '<i data-lucide="check" size="16"></i> Request Successful';
            lucide.createIcons();

            demoResult.style.display = 'none';
            comparisonView.style.display = 'block';
            responseStatus.style.display = 'inline-block';

            // Reset Slider
            compSlider.value = 50;
            updateSlider(50);
        });
    }

    if (compSlider) {
        compSlider.addEventListener('input', (e) => {
            updateSlider(e.target.value);
        });
    }

    function updateSlider(value) {
        const afterWidth = value + '%';
        const linePos = value + '%';
        
        document.querySelector('.after-img').style.width = afterWidth;
        document.querySelector('.slider-line').style.left = linePos;
        document.querySelector('.slider-button').style.left = linePos;
    }
});
