const WINTER_COMPLETED_KEY = 'anniversary_winter_completed';
const WINTER_VIDEO_CONFIG_PATH = './winter_videos.json';
const WINTER_STORY_BGM_PATH = '../../assets/audio/winter_story.mp3';

const PHASE = {
    STORY: 'STORY',
    MOVIE: 'MOVIE',
    BLESSING: 'BLESSING',
    CHEST: 'CHEST',
    OUTRO: 'OUTRO'
};

const canvas = document.getElementById('winterCanvas');
const ctx = canvas.getContext('2d');

const phaseTitleEl = document.getElementById('phase-title');
const phaseMissionEl = document.getElementById('phase-mission');
const controlsEl = document.getElementById('winter-controls');
const fadeEl = document.getElementById('winter-fade');

const storyPanel = document.getElementById('story-panel');
const storyCaptionEl = document.getElementById('story-caption');
const storyNextBtn = document.getElementById('story-next-btn');
const bgmToggleBtn = document.getElementById('bgm-toggle-btn');
const bgmVolumeSlider = document.getElementById('bgm-volume-slider');

const moviePanel = document.getElementById('movie-panel');
const movieIframe = document.getElementById('movie-iframe');
const movieFeedback = document.getElementById('movie-feedback');
const movieNextBtn = document.getElementById('movie-next-btn');

const blessingPanel = document.getElementById('blessing-panel');
const blessingNextBtn = document.getElementById('blessing-next-btn');

const chestPanel = document.getElementById('chest-panel');
const chestCodeInput = document.getElementById('chest-code-input');
const chestUnlockBtn = document.getElementById('chest-unlock-btn');
const chestFeedback = document.getElementById('chest-feedback');
const chestReward = document.getElementById('chest-reward');
const chestNextBtn = document.getElementById('chest-next-btn');

const outroPanel = document.getElementById('outro-panel');
const outroIframe = document.getElementById('outro-iframe');
const outroFeedback = document.getElementById('outro-feedback');
const finishJourneyBtn = document.getElementById('finish-journey-btn');

const dialogueUI = document.getElementById('dialogue-ui');
const speakerEl = document.getElementById('speaker-name');
const textEl = document.getElementById('dialogue-text');

const panels = [storyPanel, moviePanel, blessingPanel, chestPanel, outroPanel];

const state = {
    phase: PHASE.STORY,
    dialogueActive: false,
    currentStory: [],
    storyIndex: 0,
    onDialogueComplete: null,
    debugKeys: { o: false, p: false },
    chest: {
        code: '2504',
        unlocked: false,
        unlockAt: 0
    },
    videoConfig: {
        loaded: false,
        loadError: '',
        movieLastYear: '',
        movieThisYear: ''
    },
    audio: {
        enabled: true,
        volume: 0.6,
        loaded: false,
        hasError: false,
        waitingGesture: false
    },
    snow: []
};

const storyBgm = new Audio(WINTER_STORY_BGM_PATH);
storyBgm.loop = true;
storyBgm.preload = 'auto';
storyBgm.volume = state.audio.volume;

const storyDialogue = [
    { speaker: 'Nghĩa', text: 'Và chúng mình có một bước ngoặt rất lớn... đó là anh đi du học Hàn Quốc.' },
    { speaker: 'Nghĩa', text: 'Anh biết chúng mình đều buồn, nhưng em vẫn ở bên anh, tôn trọng quyết định của anh và cho chúng mình cơ hội.' },
    { speaker: 'Nghĩa', text: 'Dù biết sẽ có nhiều khó khăn, mình vẫn sẽ cố gắng vì một điều tốt đẹp, vì chúng mình.' },
    { speaker: 'Nghĩa', text: 'Đường dài sẽ có lúc mỏi mệt, nhưng mình cùng nhau vượt qua hết nhé em.' },
    { speaker: 'Hệ thống', text: 'Thank Phngg, hãy nhìn về phía Nghĩa trên camera nhé. Nghĩa có điều muốn nói với bạn đó.' }
];

const finalDialogue = [
    { speaker: 'Hệ thống', text: 'Cảm ơn hai bạn đã đi qua trọn hành trình Vũ Trụ Ký Ức.' },
    { speaker: 'Hệ thống', text: 'Hẹn hai bạn ở thật nhiều mùa Xuân Hạ Thu Đông tiếp theo.' }
];

function setHud(title, mission, controls) {
    phaseTitleEl.textContent = title;
    phaseMissionEl.textContent = mission;
    controlsEl.textContent = controls;
}

function transitionScene(onMid) {
    fadeEl.classList.add('active');
    setTimeout(() => {
        if (onMid) onMid();
        setTimeout(() => fadeEl.classList.remove('active'), 60);
    }, 260);
}

function showPanel(panel) {
    panels.forEach((p) => p.classList.add('hidden'));
    panel.classList.remove('hidden');
}

function playDialogue(lines, onComplete) {
    state.currentStory = lines;
    state.storyIndex = 0;
    state.dialogueActive = true;
    state.onDialogueComplete = onComplete || null;
    dialogueUI.classList.remove('hidden');
    renderDialogueLine();
}

function renderDialogueLine() {
    const line = state.currentStory[state.storyIndex];
    speakerEl.innerText = line.speaker;
    textEl.innerText = line.text;
}

dialogueUI.addEventListener('click', () => {
    if (!state.dialogueActive) return;
    state.storyIndex++;
    if (state.storyIndex >= state.currentStory.length) {
        state.dialogueActive = false;
        dialogueUI.classList.add('hidden');
        if (state.onDialogueComplete) {
            const done = state.onDialogueComplete;
            state.onDialogueComplete = null;
            done();
        }
        return;
    }
    renderDialogueLine();
});

function markWinterCompleted() {
    try {
        localStorage.setItem(WINTER_COMPLETED_KEY, '1');
    } catch (err) {
        console.warn('Cannot write winter progress to localStorage', err);
    }
}

function updateBgmToggleLabel() {
    if (state.audio.hasError) {
        bgmToggleBtn.textContent = 'BGM: FILE LỖI';
        return;
    }
    if (state.audio.enabled) {
        bgmToggleBtn.textContent = state.audio.waitingGesture ? 'BGM: TAP ĐỂ PHÁT' : 'BGM: ON';
    } else {
        bgmToggleBtn.textContent = 'BGM: OFF';
    }
}

function setBgmVolume(rawValue) {
    const next = Math.max(0, Math.min(1, Number(rawValue)));
    state.audio.volume = next;
    storyBgm.volume = next;
}

function pauseStoryBgm() {
    storyBgm.pause();
}

function playStoryBgm() {
    if (!state.audio.enabled || state.audio.hasError) return;
    const promise = storyBgm.play();
    if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
            state.audio.waitingGesture = true;
            updateBgmToggleLabel();
        });
    }
}

function setBgmEnabled(enabled) {
    state.audio.enabled = enabled;
    if (enabled) {
        playStoryBgm();
    } else {
        pauseStoryBgm();
        state.audio.waitingGesture = false;
    }
    updateBgmToggleLabel();
}

function initStoryBgm() {
    storyBgm.addEventListener('canplay', () => {
        state.audio.loaded = true;
        state.audio.hasError = false;
        updateBgmToggleLabel();
    });

    storyBgm.addEventListener('error', () => {
        state.audio.hasError = true;
        state.audio.loaded = false;
        state.audio.waitingGesture = false;
        updateBgmToggleLabel();
    });

    storyBgm.addEventListener('play', () => {
        state.audio.waitingGesture = false;
        updateBgmToggleLabel();
    });

    updateBgmToggleLabel();
}

async function loadWinterVideoConfig() {
    try {
        const resp = await fetch(WINTER_VIDEO_CONFIG_PATH, { cache: 'no-store' });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();

        state.videoConfig.movieLastYear = String(data.movieLastYear || '').trim();
        state.videoConfig.movieThisYear = String(data.movieThisYear || '').trim();
        state.videoConfig.loaded = true;
        state.videoConfig.loadError = '';
    } catch (err) {
        state.videoConfig.loaded = false;
        state.videoConfig.loadError = String(err && err.message ? err.message : err);
        console.warn('Cannot load winter_videos.json', err);
    }
}

function extractYouTubeId(raw) {
    const input = String(raw || '').trim();
    if (!input) return '';
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;

    try {
        const url = new URL(input);
        const host = url.hostname.replace(/^www\./, '');

        if (host === 'youtu.be') {
            const idFromPath = url.pathname.split('/').filter(Boolean)[0] || '';
            return /^[a-zA-Z0-9_-]{11}$/.test(idFromPath) ? idFromPath : '';
        }

        if (host === 'youtube.com' || host === 'm.youtube.com') {
            const v = url.searchParams.get('v');
            if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;

            const parts = url.pathname.split('/').filter(Boolean);
            if (parts.length >= 2 && (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live')) {
                const id = parts[1];
                return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
            }
        }
    } catch (err) {
        // Ignore and fallback to regex below.
    }

    const fallbackMatch = input.match(/([a-zA-Z0-9_-]{11})/);
    return fallbackMatch ? fallbackMatch[1] : '';
}

function buildEmbedUrl(input) {
    const id = extractYouTubeId(input);
    if (!id) return '';
    return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`;
}

function applyYoutubeToFrame(youtubeValue, iframeEl, feedbackEl) {
    const embedUrl = buildEmbedUrl(youtubeValue);
    if (!embedUrl) {
        feedbackEl.textContent = 'Video chưa được cấu hình hợp lệ trong winter_videos.json.';
        iframeEl.src = '';
        return false;
    }
    iframeEl.src = `${embedUrl}&autoplay=1`;
    feedbackEl.textContent = 'Đang phát video từ cấu hình.';
    return true;
}

function applyConfiguredMovieVideo() {
    if (!state.videoConfig.loaded) {
        movieIframe.src = '';
        movieFeedback.textContent = `Không tải được winter_videos.json (${state.videoConfig.loadError || 'unknown'}).`;
        return;
    }
    applyYoutubeToFrame(state.videoConfig.movieLastYear, movieIframe, movieFeedback);
}

function applyConfiguredOutroVideo() {
    if (!state.videoConfig.loaded) {
        outroIframe.src = '';
        outroFeedback.textContent = `Không tải được winter_videos.json (${state.videoConfig.loadError || 'unknown'}).`;
        return;
    }
    applyYoutubeToFrame(state.videoConfig.movieThisYear, outroIframe, outroFeedback);
}

function startStoryPhase() {
    state.phase = PHASE.STORY;
    showPanel(storyPanel);
    storyNextBtn.classList.add('hidden');
    storyCaptionEl.textContent = 'Khoảnh khắc này dành cho những lời thương gửi tới Thank Phngg.';
    setHud(
        'Mùa Đông - Đêm Tâm Sự',
        'Lắng nghe những lời Nghĩa muốn nói với Thank Phngg.',
        'Click hộp thoại để tiếp tục | Debug skip: O + P'
    );
    playStoryBgm();

    playDialogue(storyDialogue, () => {
        storyCaptionEl.textContent = 'Đây là lúc Nghĩa bày tỏ những lời yêu thương ngoài đời. Khi sẵn sàng, nhấn Next để tiếp tục.';
        storyNextBtn.classList.remove('hidden');
    });
}

function startMoviePhase() {
    state.phase = PHASE.MOVIE;
    showPanel(moviePanel);
    pauseStoryBgm();
    setHud(
        'Rạp Phim Ký Ức',
        'Phát video kỷ niệm của năm ngoái trên màn chiếu lớn.',
        'Video sẽ phát tự động theo cấu hình | Next để tiếp tục'
    );
    applyConfiguredMovieVideo();
}

function startBlessingPhase() {
    state.phase = PHASE.BLESSING;
    showPanel(blessingPanel);
    setHud(
        'Mảnh Gợi Ý Cuối',
        'Chúc mừng hai bạn đã đi qua đủ bốn mùa.',
        'Nhấn Next để tới Rương Kỷ Vật'
    );
}

function startChestPhase() {
    state.phase = PHASE.CHEST;
    showPanel(chestPanel);
    chestCodeInput.value = '';
    chestFeedback.textContent = state.chest.unlocked ? 'Rương đã mở rồi, bạn có thể tiếp tục.' : '';
    chestReward.classList.toggle('hidden', !state.chest.unlocked);
    setHud(
        'Mở Rương Kỷ Vật',
        'Nhập mã gồm 4 chữ số thu được từ các mùa.',
        'Mã: Xuân + Hạ + Thu + Đông | Enter để mở khóa'
    );
}

function startOutroPhase() {
    state.phase = PHASE.OUTRO;
    showPanel(outroPanel);
    setHud(
        'Video Kỷ Niệm Năm Nay',
        'Phát video tổng kết năm nay để khép lại hành trình.',
        'Video sẽ phát tự động theo cấu hình | Kết thúc hành trình'
    );
    applyConfiguredOutroVideo();
}

function unlockChest() {
    if (state.phase !== PHASE.CHEST || state.dialogueActive) return;
    if (state.chest.unlocked) return;

    const entered = chestCodeInput.value.trim();
    if (entered !== state.chest.code) {
        chestFeedback.textContent = 'Chưa đúng mã rồi, thử lại nhé. Gợi ý: 2-5-0-4.';
        return;
    }

    state.chest.unlocked = true;
    state.chest.unlockAt = performance.now();
    chestFeedback.textContent = 'Chính xác! Rương đã mở, kỷ vật đang xuất hiện.';
    chestReward.classList.remove('hidden');
    markWinterCompleted();
}

function finishJourney() {
    if (state.dialogueActive) return;
    markWinterCompleted();
    finishJourneyBtn.disabled = true;
    finishJourneyBtn.textContent = 'Đang kết thúc...';
    playDialogue(finalDialogue, () => {
        window.location.href = '../../lobby.html';
    });
}

function handleDebugSkip() {
    if (state.dialogueActive) {
        state.storyIndex = state.currentStory.length - 1;
        dialogueUI.click();
        return;
    }

    if (state.phase === PHASE.STORY) {
        transitionScene(() => startMoviePhase());
        return;
    }
    if (state.phase === PHASE.MOVIE) {
        transitionScene(() => startBlessingPhase());
        return;
    }
    if (state.phase === PHASE.BLESSING) {
        transitionScene(() => startChestPhase());
        return;
    }
    if (state.phase === PHASE.CHEST) {
        if (!state.chest.unlocked) {
            chestCodeInput.value = state.chest.code;
            unlockChest();
        } else {
            transitionScene(() => startOutroPhase());
        }
        return;
    }
    if (state.phase === PHASE.OUTRO) {
        finishJourney();
    }
}

function initSnow() {
    state.snow = [];
    for (let i = 0; i < 84; i++) {
        state.snow.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: 1.4 + Math.random() * 2.8,
            speedY: 0.4 + Math.random() * 1.1,
            drift: -0.4 + Math.random() * 0.8
        });
    }
}

function updateSnow() {
    state.snow.forEach((flake) => {
        flake.y += flake.speedY;
        flake.x += flake.drift;
        if (flake.y > canvas.height + 8) {
            flake.y = -8;
            flake.x = Math.random() * canvas.width;
        }
        if (flake.x > canvas.width + 6) flake.x = -6;
        if (flake.x < -6) flake.x = canvas.width + 6;
    });
}

function drawSnow(alpha = 0.8) {
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    state.snow.forEach((flake) => {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
        ctx.fill();
    });
}

function drawStoryScene() {
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#2e1f47');
    bg.addColorStop(0.52, '#1e3a5f');
    bg.addColorStop(1, '#263238');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawSnow(0.78);

    ctx.fillStyle = '#37474f';
    ctx.fillRect(0, 560, canvas.width, 190);
    ctx.fillStyle = '#eceff1';
    ctx.fillRect(0, 560, canvas.width, 24);

    ctx.fillStyle = '#5d4037';
    for (let i = 0; i < 7; i++) {
        const x = 80 + i * 170;
        ctx.fillRect(x, 320, 16, 240);
        ctx.fillStyle = 'rgba(255, 213, 79, 0.2)';
        ctx.beginPath();
        ctx.arc(x + 8, 340, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5d4037';
    }

    // Two silhouettes
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(810, 430, 44, 120);
    ctx.fillRect(862, 430, 44, 120);
    ctx.beginPath();
    ctx.arc(832, 410, 22, 0, Math.PI * 2);
    ctx.arc(884, 410, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffe082';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(854, 490);
    ctx.lineTo(862, 492);
    ctx.stroke();
}

function drawMovieScene() {
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#212121');
    bg.addColorStop(0.66, '#0d1b2a');
    bg.addColorStop(1, '#000');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Cinema screen and frame.
    ctx.fillStyle = '#37474f';
    ctx.fillRect(140, 70, 920, 350);
    ctx.fillStyle = '#eceff1';
    ctx.fillRect(170, 96, 860, 300);
    ctx.fillStyle = '#546e7a';
    ctx.fillRect(180, 106, 840, 280);

    // Seats.
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 12; col++) {
            const x = 90 + col * 88;
            const y = 460 + row * 60;
            ctx.fillStyle = row % 2 === 0 ? '#8e2430' : '#6b1f28';
            ctx.fillRect(x, y, 64, 26);
            ctx.fillRect(x + 6, y - 14, 52, 14);
        }
    }
}

function drawBlessingScene() {
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#4a148c');
    bg.addColorStop(0.48, '#00695c');
    bg.addColorStop(1, '#1b5e20');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawSnow(0.5);

    for (let i = 0; i < 22; i++) {
        const x = 60 + i * 52;
        ctx.fillStyle = i % 2 === 0 ? '#ffecb3' : '#80deea';
        ctx.beginPath();
        ctx.arc(x, 118 + Math.sin(i) * 8, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.font = '220px VT323';
    ctx.fillText('4', 500, 480);
}

function drawChest(x, y, unlocked) {
    const glow = 0.32 + Math.sin(performance.now() * 0.006) * 0.12;
    ctx.fillStyle = `rgba(255, 224, 178, ${Math.max(0.12, glow)})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 90, 160, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5d4037';
    ctx.fillRect(x - 130, y - 8, 260, 120);

    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(x - 122, y, 244, 104);

    if (unlocked) {
        ctx.fillStyle = '#a1887f';
        ctx.fillRect(x - 132, y - 80, 264, 46);
        ctx.fillStyle = '#ffecb3';
        ctx.fillRect(x - 16, y + 34, 32, 32);
    } else {
        ctx.fillStyle = '#a1887f';
        ctx.fillRect(x - 130, y - 56, 260, 54);
        ctx.fillStyle = '#ffecb3';
        ctx.fillRect(x - 14, y + 10, 28, 40);
    }

    ctx.strokeStyle = '#ffcc80';
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 122, y, 244, 104);
    ctx.strokeRect(x - 130, unlocked ? y - 80 : y - 56, 260, unlocked ? 46 : 54);
}

function drawChestScene() {
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#263238');
    bg.addColorStop(0.56, '#1e88e5');
    bg.addColorStop(1, '#004d40');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawSnow(0.65);

    ctx.fillStyle = '#4e342e';
    ctx.fillRect(0, 560, canvas.width, 190);

    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.moveTo(430, 560);
    ctx.lineTo(600, 390);
    ctx.lineTo(770, 560);
    ctx.closePath();
    ctx.fill();

    drawChest(600, 450, state.chest.unlocked);
}

function drawOutroScene() {
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#283593');
    bg.addColorStop(0.52, '#00838f');
    bg.addColorStop(1, '#4e342e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawSnow(0.72);

    ctx.fillStyle = '#3e2723';
    ctx.fillRect(0, 570, canvas.width, 180);

    // Decorative warm lights
    for (let i = 0; i < 18; i++) {
        const x = 48 + i * 64;
        const y = 170 + Math.sin(i * 0.9 + performance.now() * 0.004) * 8;
        ctx.fillStyle = i % 2 === 0 ? '#ffcc80' : '#ffab91';
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawCurrentScene() {
    if (state.phase === PHASE.STORY) drawStoryScene();
    else if (state.phase === PHASE.MOVIE) drawMovieScene();
    else if (state.phase === PHASE.BLESSING) drawBlessingScene();
    else if (state.phase === PHASE.CHEST) drawChestScene();
    else drawOutroScene();
}

function updateGame() {
    updateSnow();
}

function gameLoop() {
    updateGame();
    drawCurrentScene();
    requestAnimationFrame(gameLoop);
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'o' || e.key === 'p') {
        state.debugKeys[e.key] = true;
        if (state.debugKeys.o && state.debugKeys.p) handleDebugSkip();
    }
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'o' || e.key === 'p') state.debugKeys[e.key] = false;
});

storyNextBtn.addEventListener('click', () => {
    transitionScene(() => startMoviePhase());
});

movieNextBtn.addEventListener('click', () => {
    transitionScene(() => startBlessingPhase());
});

blessingNextBtn.addEventListener('click', () => {
    transitionScene(() => startChestPhase());
});

chestUnlockBtn.addEventListener('click', unlockChest);
chestCodeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        unlockChest();
    }
});

chestNextBtn.addEventListener('click', () => {
    if (!state.chest.unlocked) return;
    transitionScene(() => startOutroPhase());
});

finishJourneyBtn.addEventListener('click', finishJourney);

bgmToggleBtn.addEventListener('click', () => {
    setBgmEnabled(!state.audio.enabled);
});

bgmVolumeSlider.addEventListener('input', () => {
    setBgmVolume(Number(bgmVolumeSlider.value) / 100);
});

window.addEventListener('pointerdown', () => {
    if (state.phase !== PHASE.STORY) return;
    if (state.audio.enabled && state.audio.waitingGesture) playStoryBgm();
}, { once: false });

window.addEventListener('beforeunload', () => {
    pauseStoryBgm();
});

window.addEventListener('load', async () => {
    await loadWinterVideoConfig();
    initStoryBgm();
    setBgmVolume(Number(bgmVolumeSlider.value) / 100);
    initSnow();
    startStoryPhase();
    gameLoop();
});
