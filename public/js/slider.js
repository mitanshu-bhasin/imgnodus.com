const sliderInner = document.getElementById('sliderInner');
const dots = document.querySelectorAll('.dot');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
let currentSlide = 0;
const totalSlides = 3;
const slideInterval = 5000;

function updateSlider() {
    sliderInner.style.transform = `translateX(-${currentSlide * 100}%)`;
    
    // Update dots
    dots.forEach((dot, index) => {
        dot.classList.toggle('active', index === currentSlide);
    });
}

function advanceSlide() {
    currentSlide = (currentSlide + 1) % totalSlides;
    updateSlider();
}

function prevSlide() {
    currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
    updateSlider();
    resetTimer();
}

function nextSlide() {
    currentSlide = (currentSlide + 1) % totalSlides;
    updateSlider();
    resetTimer();
}

// Auto slide
let autoSlide = setInterval(advanceSlide, slideInterval);

function resetTimer() {
    clearInterval(autoSlide);
    autoSlide = setInterval(advanceSlide, slideInterval);
}

// Navigation Events
prevBtn.addEventListener('click', prevSlide);
nextBtn.addEventListener('click', nextSlide);

dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
        currentSlide = index;
        updateSlider();
        resetTimer();
    });
});

// Pause on hover
sliderInner.parentElement.addEventListener('mouseenter', () => clearInterval(autoSlide));
sliderInner.parentElement.addEventListener('mouseleave', () => {
    autoSlide = setInterval(advanceSlide, slideInterval);
});
