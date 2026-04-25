// js/landing.js
const text = "Our Journey – 2 Years Anniversary";
let index = 0;
const RUN_SESSION_KEY = 'anniversary_run_active';
const SPRING_COMPLETED_KEY = 'anniversary_spring_completed';
const SUMMER_COMPLETED_KEY = 'anniversary_summer_completed';
const AUTUMN_COMPLETED_KEY = 'anniversary_autumn_completed';
const WINTER_COMPLETED_KEY = 'anniversary_winter_completed';

function typeWriter() {
    const textElement = document.getElementById("typewriter-text");
    if (index < text.length) {
        textElement.innerHTML += text.charAt(index);
        index++;
        setTimeout(typeWriter, 100);
    }
}

// Khởi động hiệu ứng khi trang tải xong
window.addEventListener('load', typeWriter);

function initCharacterFaces() {
    const cards = document.querySelectorAll('.character');
    cards.forEach((card) => {
        const img = card.querySelector('.face-img');
        const placeholder = card.querySelector('.placeholder-face');
        if (!img || !placeholder) return;

        const showImage = () => {
            img.style.display = 'block';
            placeholder.style.display = 'none';
        };
        const showFallback = () => {
            img.style.display = 'none';
            placeholder.style.display = 'block';
        };

        img.addEventListener('load', showImage);
        img.addEventListener('error', showFallback);

        if (img.complete && img.naturalWidth > 0) showImage();
        else if (img.complete && img.naturalWidth === 0) showFallback();
    });
}

window.addEventListener('load', initCharacterFaces);

function startNewJourneyRun() {
    try {
        localStorage.removeItem(SPRING_COMPLETED_KEY);
        localStorage.removeItem(SUMMER_COMPLETED_KEY);
        localStorage.removeItem(AUTUMN_COMPLETED_KEY);
        localStorage.removeItem(WINTER_COMPLETED_KEY);
        sessionStorage.setItem(RUN_SESSION_KEY, '1');
    } catch (err) {
        console.warn('Cannot reset progress for a new journey run', err);
    }
}

function startJourney() {
    startNewJourneyRun();

    // Hiệu ứng mờ dần (Fade out)
    document.body.style.transition = "opacity 1s ease-in-out";
    document.body.style.opacity = "0";
    
    // Đợi 1 giây cho hiệu ứng chạy xong rồi mới chuyển trang
    setTimeout(() => {
        window.location.href = "game.html";
    }, 1000);
}
