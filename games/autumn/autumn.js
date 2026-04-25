const AUTUMN_COMPLETED_KEY = 'anniversary_autumn_completed';

const PHASE = {
    INTRO: 'INTRO',
    KARAOKE: 'KARAOKE',
    CAMP: 'CAMP',
    EPILOGUE: 'EPILOGUE'
};

const CAMP_STEP = {
    COLLECT: 'COLLECT',
    TENT: 'TENT',
    FIRE: 'FIRE',
    GALLERY: 'GALLERY'
};

const canvas = document.getElementById('autumnCanvas');
const ctx = canvas.getContext('2d');

const phaseTitleEl = document.getElementById('phase-title');
const phaseMissionEl = document.getElementById('phase-mission');
const controlsEl = document.getElementById('autumn-controls');
const fadeEl = document.getElementById('autumn-fade');

const karaokePanel = document.getElementById('karaoke-panel');
const karaokeSongMetaEl = document.getElementById('karaoke-song-meta');
const karaokePromptEl = document.getElementById('karaoke-prompt');
const karaokeMediaWrapEl = document.getElementById('karaoke-media-wrap');
const karaokeMediaVideoEl = document.getElementById('karaoke-media-video');
const karaokeAnswerAreaEl = document.getElementById('karaoke-answer-area');
const karaokeInputEl = document.getElementById('karaoke-answer-input');
const karaokeSubmitBtn = document.getElementById('karaoke-submit-btn');
const karaokeSkipBtn = document.getElementById('karaoke-skip-btn');
const karaokeResultEl = document.getElementById('karaoke-result');

const campGalleryPanel = document.getElementById('camp-gallery-panel');
const finishAutumnBtn = document.getElementById('finish-autumn-btn');
const epilogueEl = document.getElementById('autumn-epilogue');
const returnLobbyBtn = document.getElementById('return-lobby-btn');

const dialogueUI = document.getElementById('dialogue-ui');
const speakerEl = document.getElementById('speaker-name');
const textEl = document.getElementById('dialogue-text');

const state = {
    phase: PHASE.INTRO,
    dialogueActive: false,
    currentStory: [],
    storyIndex: 0,
    onDialogueComplete: null,
    debugKeys: { o: false, p: false },
    karaoke: {
        songs: [],
        loadError: '',
        loadTriedUrls: [],
        index: 0,
        answering: false,
        awaitingResume: false,
        mediaEl: null,
        mediaType: 'audio',
        pauseAtSec: 0,
        pausedForLyric: false,
        songToken: 0
    },
    camp: {
        step: CAMP_STEP.COLLECT,
        collected: { tentBag: false, firewood: false, kettle: false },
        hotspots: {
            tentBag: { x: 140, y: 510, w: 120, h: 80, label: 'Túi lều' },
            firewood: { x: 430, y: 550, w: 130, h: 70, label: 'Củi khô' },
            kettle: { x: 920, y: 520, w: 100, h: 90, label: 'Ấm nước' }
        },
        tentProgress: 0,
        fire: {
            needleX: 220,
            dir: 1,
            speed: 5.2,
            barMinX: 220,
            barMaxX: 980,
            zoneMinW: 68,
            zoneMaxW: 180,
            zoneX: 500,
            zoneW: 170,
            zoneDir: 1,
            zoneSpeed: 0.8,
            level: 1,
            success: 0,
            target: 5,
            levelConfigs: [
                { speed: 5.2, zoneW: 172, zoneSpeed: 0.8 },
                { speed: 6.2, zoneW: 145, zoneSpeed: 1.05 },
                { speed: 7.4, zoneW: 118, zoneSpeed: 1.35 },
                { speed: 8.7, zoneW: 96, zoneSpeed: 1.65 },
                { speed: 9.8, zoneW: 76, zoneSpeed: 2.05 }
            ]
        }
    }
};

const introDialogue = [
    { speaker: 'Người Dẫn Đường', text: 'Chào mừng đến Trạm Mùa Thu, mùa của trải nghiệm và những chuyến đi chill chill.' },
    { speaker: 'Thank Phngg', text: 'Nghe là thấy mùi kỷ niệm rồi đó.' },
    { speaker: 'Nghĩa', text: 'Mình bắt đầu với phòng karaoke quen thuộc nhé!' }
];

const afterKaraokeDialogue = [
    { speaker: 'Hệ thống', text: 'Set karaoke khép lại. Đúng là những bài hát của kỷ niệm.' },
    { speaker: 'Thank Phngg', text: 'Qua phần cắm trại thôi nào, em muốn đốt lửa sớm.' }
];

const afterCollectDialogue = [
    { speaker: 'Nghĩa', text: 'Đủ đồ rồi. Mình dựng lều trước nhé.' }
];

const afterTentDialogue = [
    { speaker: 'Thank Phngg', text: 'Lều ổn rồi, giờ nhóm lửa thôi.' }
];

const afterFireDialogue = [
    { speaker: 'Hệ thống', text: 'Lửa đã cháy ổn định, ảnh kỷ niệm từ chuyến đi đang được mở ra.' }
];

const epilogueDialogue = [
    { speaker: 'Người Dẫn Đường', text: 'Những trải nghiệm đẹp nhất là khi hai bạn đi qua mọi thứ cùng nhau.' },
    { speaker: 'Người Dẫn Đường', text: 'Mảnh gợi ý của mùa thu đã rõ: con số thứ hai là 0.' },
    { speaker: 'Nghĩa', text: 'Mình quay lại Lobby, chuẩn bị cho cổng Mùa Đông thôi.' }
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
        setTimeout(() => fadeEl.classList.remove('active'), 40);
    }, 220);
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

function normalizeText(text) {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

function resolveSongMedia(song) {
    const path = String(song.media || song.audio || '').trim();
    const isVideo = /\.mp4($|\?)/i.test(path);
    return { path, isVideo };
}

function setKaraokeVideoVisible(visible) {
    karaokeMediaWrapEl.classList.toggle('hidden', !visible);
    if (!visible) {
        karaokeMediaVideoEl.pause();
        karaokeMediaVideoEl.removeAttribute('src');
        karaokeMediaVideoEl.load();
    }
}

function setKaraokeAnswerVisible(visible) {
    karaokeAnswerAreaEl.classList.toggle('hidden', !visible);
}

function cleanupKaraokeAudio() {
    const karaoke = state.karaoke;
    if (karaoke.mediaEl) {
        karaoke.mediaEl.pause();
        karaoke.mediaEl.ontimeupdate = null;
        karaoke.mediaEl.onplay = null;
        karaoke.mediaEl.onended = null;
        if (typeof karaoke.mediaEl.removeAttribute === 'function') karaoke.mediaEl.removeAttribute('src');
        if (karaoke.mediaEl.tagName && karaoke.mediaEl.tagName.toLowerCase() === 'video') karaoke.mediaEl.load();
        karaoke.mediaEl = null;
    }
    karaoke.answering = false;
    karaoke.awaitingResume = false;
    karaoke.mediaType = 'audio';
    karaoke.pauseAtSec = 0;
    karaoke.pausedForLyric = false;
    karaokeInputEl.value = '';
    karaokeInputEl.disabled = true;
    karaokeInputEl.placeholder = 'Nhập câu hát tiếp theo...';
    karaokeSubmitBtn.textContent = 'Chấm Đáp Án (Enter)';
    karaokeResultEl.textContent = '';
    setKaraokeAnswerVisible(false);
    setKaraokeVideoVisible(false);
}

function gotoNextKaraokeSong() {
    const karaoke = state.karaoke;
    karaoke.songToken++;
    cleanupKaraokeAudio();
    karaoke.index++;
    if (karaoke.index >= karaoke.songs.length) {
        completeKaraoke();
        return;
    }
    transitionScene(() => startKaraokeSong());
}

function describeKaraokeLoadError(loadError) {
    const protocol = window.location.protocol || '(unknown)';
    const err = String(loadError || '').toLowerCase();

    if (protocol === 'file:') {
        return 'Ban dang mo game bang file://. Trinh duyet se chan fetch JSON/media. Hay mo bang local server (http://localhost:port).';
    }

    if (err.includes('unexpected token <')) {
        return 'Server dang tra ve HTML thay vi JSON (thuong do sai route/static root).';
    }

    if (err.includes('failed to fetch') || err.includes('networkerror') || err.includes('load failed')) {
        return 'Khong ket noi duoc file JSON (co the do CORS, sai origin, hoac server chua mo thu muc goc dung).';
    }

    if (err.includes('http 404')) {
        return 'Khong tim thay karaoke_songs.json (404). Kiem tra duong dan va thu muc server root.';
    }

    return 'Khong doc duoc karaoke_songs.json. Vui long kiem tra server va duong dan file.';
}

async function loadKaraokeSongs() {
    const targets = [
        './karaoke_songs.json',
        new URL('./karaoke_songs.json', window.location.href).toString()
    ];
    state.karaoke.loadTriedUrls = targets.slice();
    let lastError = '';

    for (const target of targets) {
        try {
            const resp = await fetch(target, { cache: 'no-store' });
            if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
            const songs = await resp.json();
            if (Array.isArray(songs) && songs.length >= 1) {
                state.karaoke.loadError = '';
                return songs.slice(0, 5);
            }
            throw new Error('JSON phải là mảng bài hát');
        } catch (err) {
            const raw = String(err && err.message ? err.message : err);
            lastError = `${raw} @ ${target}`;
        }
    }

    state.karaoke.loadError = lastError || 'Không xác định';
    console.warn('Load karaoke_songs.json failed.', state.karaoke.loadError);
    return [];
}

function startKaraokeSong() {
    const karaoke = state.karaoke;
    const song = karaoke.songs[karaoke.index];
    if (!song) {
        if (karaoke.songs.length === 0) {
            const hint = describeKaraokeLoadError(karaoke.loadError);
            const tried = (karaoke.loadTriedUrls || []).join(' | ');
            karaokeSongMetaEl.textContent = 'Chưa tải được danh sách bài hát';
            karaokePromptEl.textContent = `${hint} Protocol hien tai: ${window.location.protocol || '(unknown)'}. URL da thu: ${tried || '(none)'}`;
            karaokeResultEl.textContent = '';
            setKaraokeAnswerVisible(false);
            setKaraokeVideoVisible(false);
            karaokeSkipBtn.textContent = 'Bỏ qua Karaoke';
            console.error('Karaoke songs load failed.', {
                protocol: window.location.protocol,
                pageUrl: window.location.href,
                triedUrls: karaoke.loadTriedUrls,
                error: karaoke.loadError
            });
            return;
        }

        karaokeSkipBtn.textContent = 'Skip Bài Này';
        completeKaraoke();
        return;
    }

    cleanupKaraokeAudio();
    const songToken = ++karaoke.songToken;
    karaoke.pauseAtSec = Math.max(1, Number(song.pauseAtSec) || 7);
    karaoke.pausedForLyric = false;

    karaokeSongMetaEl.textContent = `Bài ${karaoke.index + 1}/5: ${song.title} - ${song.artist}`;
    karaokePromptEl.textContent = song.lyricPrompt || 'Đến đoạn dừng rồi, nhập câu hát tiếp theo.';
    karaokeResultEl.textContent = 'Đang phát đoạn nhạc...';
    karaokeSkipBtn.textContent = 'Skip Bài Này';
    setKaraokeAnswerVisible(false);

    const media = resolveSongMedia(song);
    if (!media.path) {
        karaokeResultEl.textContent = 'Bài này chưa có media path trong JSON. Bạn có thể nhập lyric để tiếp tục trải nghiệm.';
        karaoke.answering = true;
        setKaraokeAnswerVisible(true);
        karaokeInputEl.disabled = false;
        karaokeInputEl.placeholder = 'Nhập câu hát tiếp theo...';
        karaokeInputEl.focus();
        return;
    }

    if (media.isVideo) {
        karaoke.mediaType = 'video';
        karaoke.mediaEl = karaokeMediaVideoEl;
        karaokeMediaVideoEl.src = media.path;
        karaokeMediaVideoEl.volume = 0.8;
        karaokeMediaVideoEl.currentTime = 0;
        karaokeMediaVideoEl.controls = true;
        setKaraokeVideoVisible(true);
    } else {
        karaoke.mediaType = 'audio';
        karaoke.mediaEl = new Audio(media.path);
        karaoke.mediaEl.volume = 0.8;
        setKaraokeVideoVisible(false);
    }

    karaoke.mediaEl.ontimeupdate = () => {
        if (state.phase !== PHASE.KARAOKE || karaoke.songToken !== songToken) return;
        if (karaoke.pausedForLyric || karaoke.awaitingResume || karaoke.answering) return;
        if (karaoke.mediaEl.currentTime < karaoke.pauseAtSec) return;

        karaoke.pausedForLyric = true;
        karaoke.mediaEl.pause();
        karaoke.answering = true;
        setKaraokeAnswerVisible(true);
        karaokeInputEl.disabled = false;
        karaokeInputEl.placeholder = 'Nhập câu hát tiếp theo...';
        karaokeInputEl.focus();
        karaokeResultEl.textContent = 'Đến câu chủ chốt rồi, nhập câu tiếp theo và nhấn Enter.';
    };

    karaoke.mediaEl.onended = () => {
        if (state.phase !== PHASE.KARAOKE || karaoke.songToken !== songToken) return;
        gotoNextKaraokeSong();
    };

    karaoke.mediaEl.play().catch(() => {
        if (state.phase !== PHASE.KARAOKE || karaoke.songToken !== songToken) return;
        if (karaoke.mediaType === 'video') {
            karaokeResultEl.textContent = 'Trình duyệt đang chặn tự phát video. Hãy bấm Play trên video để bắt đầu.';
            return;
        }
        karaokeResultEl.textContent = 'Không phát được audio, bạn có thể Skip sang bài tiếp theo.';
    });
}

function handleKaraokeSubmit() {
    const karaoke = state.karaoke;
    if (state.phase !== PHASE.KARAOKE || state.dialogueActive) return;
    const song = karaoke.songs[karaoke.index];
    if (!song) return;

    if (karaoke.answering) {
        karaoke.answering = false;
        karaoke.awaitingResume = true;
        karaokeInputEl.disabled = true;

        const guess = normalizeText(karaokeInputEl.value);
        const rawAnswers = Array.isArray(song.answer) ? song.answer : [song.answer];
        const normalizedAnswers = rawAnswers.map((ans) => normalizeText(String(ans || ''))).filter(Boolean);

        const hasGuess = guess.length > 0;
        const correct = hasGuess && normalizedAnswers.some((ans) => guess === ans || guess.includes(ans) || ans.includes(guess));
        if (correct) {
            karaokeResultEl.textContent = 'Chuẩn luôn. Nhấn Enter lần nữa để phát tiếp bài hát.';
        } else {
            karaokeResultEl.textContent = `Đáp án tham khảo: ${rawAnswers[0] || '(trống)'}. Nhấn Enter lần nữa để phát tiếp.`;
        }

        karaokeSubmitBtn.textContent = 'Phát Tiếp (Enter)';
        karaokeSubmitBtn.focus();
        return;
    }

    if (karaoke.awaitingResume) {
        karaoke.awaitingResume = false;
        karaokeSubmitBtn.textContent = 'Chấm Đáp Án (Enter)';
        setKaraokeAnswerVisible(false);
        karaokeResultEl.textContent = 'Đang phát tiếp đoạn còn lại...';
        if (karaoke.mediaEl) {
            karaoke.mediaEl.play().catch(() => {
                karaoke.awaitingResume = true;
                if (karaoke.mediaType === 'video') {
                    karaokeResultEl.textContent = 'Bấm Play trên video để phát tiếp đoạn còn lại.';
                } else {
                    gotoNextKaraokeSong();
                }
            });
        } else {
            gotoNextKaraokeSong();
        }
    }
}

function handleKaraokeSkipSong() {
    if (state.phase !== PHASE.KARAOKE || state.dialogueActive) return;
    gotoNextKaraokeSong();
}

function startKaraoke() {
    state.phase = PHASE.KARAOKE;
    campGalleryPanel.classList.add('hidden');
    epilogueEl.classList.add('hidden');
    karaokePanel.classList.remove('hidden');

    setHud(
        'Mini-game 1: Karaoke Music Box',
        'Video sẽ dừng ở câu chủ chốt, điền lyric rồi phát tiếp.',
        'Nhập lyric: Enter | Enter lần 2: phát tiếp | Skip bài: nút Skip'
    );

    state.karaoke.index = 0;
    state.karaoke.songToken = 0;
    startKaraokeSong();
}

function completeKaraoke() {
    cleanupKaraokeAudio();
    karaokePanel.classList.add('hidden');
    playDialogue(afterKaraokeDialogue, () => {
        transitionScene(() => startCamping());
    });
}

function startCamping() {
    state.phase = PHASE.CAMP;
    state.camp.step = CAMP_STEP.COLLECT;
    state.camp.collected = { tentBag: false, firewood: false, kettle: false };
    state.camp.tentProgress = 0;
    state.camp.fire.success = 0;
    state.camp.fire.level = 1;
    state.camp.fire.needleX = state.camp.fire.barMinX;
    state.camp.fire.dir = 1;
    state.camp.fire.zoneDir = 1;
    state.camp.fire.zoneX = state.camp.fire.barMinX + 260;
    applyFireDifficulty();

    setHud(
        'Mini-game 2: Cắm Trại Hòa Bình',
        'Nhặt đồ -> dựng lều -> nhóm lửa -> xem album kỷ niệm.',
        'Nhặt đồ: Click | Dựng lều: Space | Nhóm lửa: Space đúng nhịp (độ khó tăng dần)'
    );
}

function applyFireDifficulty() {
    const fire = state.camp.fire;
    const idx = Math.max(0, Math.min(fire.levelConfigs.length - 1, fire.success));
    const cfg = fire.levelConfigs[idx];
    fire.level = idx + 1;
    fire.speed = cfg.speed;
    fire.zoneSpeed = cfg.zoneSpeed;
    fire.zoneW = Math.max(fire.zoneMinW, Math.min(fire.zoneMaxW, cfg.zoneW));

    const zoneMinX = fire.barMinX;
    const zoneMaxX = fire.barMaxX - fire.zoneW;
    if (fire.zoneX < zoneMinX || fire.zoneX > zoneMaxX) {
        fire.zoneX = zoneMinX + (zoneMaxX - zoneMinX) * 0.5;
    }
}

function allCampItemsCollected() {
    return Object.values(state.camp.collected).every(Boolean);
}

function collectCampItem(itemKey) {
    if (state.camp.collected[itemKey]) return;
    state.camp.collected[itemKey] = true;
    if (allCampItemsCollected()) {
        playDialogue(afterCollectDialogue, () => {
            state.camp.step = CAMP_STEP.TENT;
        });
    }
}

function handleCampClick(mx, my) {
    if (state.camp.step !== CAMP_STEP.COLLECT) return;
    const hotspots = state.camp.hotspots;
    for (const [key, spot] of Object.entries(hotspots)) {
        if (state.camp.collected[key]) continue;
        if (mx >= spot.x && mx <= spot.x + spot.w && my >= spot.y && my <= spot.y + spot.h) {
            collectCampItem(key);
            return;
        }
    }
}

function handleCampSpace() {
    if (state.camp.step === CAMP_STEP.TENT) {
        state.camp.tentProgress = Math.min(100, state.camp.tentProgress + 10);
        if (state.camp.tentProgress >= 100) {
            playDialogue(afterTentDialogue, () => {
                state.camp.step = CAMP_STEP.FIRE;
            });
        }
        return;
    }

    if (state.camp.step === CAMP_STEP.FIRE) {
        const fire = state.camp.fire;
        const inZone = fire.needleX >= fire.zoneX && fire.needleX <= fire.zoneX + fire.zoneW;
        if (inZone) {
            fire.success++;
            applyFireDifficulty();
            const zoneMinX = fire.barMinX;
            const zoneMaxX = fire.barMaxX - fire.zoneW;
            const randomFactor = Math.random();
            fire.zoneX = zoneMinX + (zoneMaxX - zoneMinX) * randomFactor;
        } else {
            fire.success = Math.max(0, fire.success - 1);
            applyFireDifficulty();
        }

        if (fire.success >= fire.target) {
            playDialogue(afterFireDialogue, () => {
                openCampGallery();
            });
        }
    }
}

function openCampGallery() {
    state.camp.step = CAMP_STEP.GALLERY;
    campGalleryPanel.classList.remove('hidden');
    setHud(
        'Album Cắm Trại',
        'Xem các ảnh và để ý gợi ý nằm trong một bức ảnh.',
        'Sau khi xem xong, nhấn Hoàn Tất Trạm Mùa Thu'
    );
}

function markAutumnCompleted() {
    try {
        localStorage.setItem(AUTUMN_COMPLETED_KEY, '1');
    } catch (err) {
        console.warn('Cannot write autumn progress to localStorage', err);
    }
}

function finishAutumn() {
    campGalleryPanel.classList.add('hidden');
    playDialogue(epilogueDialogue, () => {
        state.phase = PHASE.EPILOGUE;
        markAutumnCompleted();
        epilogueEl.classList.remove('hidden');
        setHud(
            'Trạm Mùa Thu Hoàn Thành',
            'Mảnh gợi ý thứ ba đã rõ: số 0.',
            'Nhấn Quay Về Lobby để đi tiếp cổng Mùa Đông.'
        );
    });
}

function drawBackground() {
    const bg = ctx.createLinearGradient(0, 0, 0, 750);
    bg.addColorStop(0, '#ffe0b2');
    bg.addColorStop(0.52, '#ffb74d');
    bg.addColorStop(1, '#6d4c41');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 750);
}

function drawKaraokeScene() {
    drawBackground();
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(80, 120, 1040, 520);
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(120, 160, 420, 400);
    ctx.fillStyle = '#ffcc80';
    ctx.font = '48px VT323';
    ctx.fillText('MUSIC BOX', 190, 210);
    ctx.fillStyle = '#fff3e0';
    ctx.fillRect(190, 250, 280, 220);
    ctx.fillStyle = '#37474f';
    ctx.fillRect(620, 220, 420, 280);
    ctx.fillStyle = '#eceff1';
    ctx.font = '30px VT323';
    ctx.fillText('Màn hình lyric đang chạy...', 665, 300);
}

function drawTent(progress) {
    const size = 240 + progress * 1.5;
    const baseX = 470;
    const baseY = 570;
    const half = size / 2;

    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.moveTo(baseX, baseY - size * 0.75);
    ctx.lineTo(baseX - half, baseY);
    ctx.lineTo(baseX + half, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#a1887f';
    ctx.beginPath();
    ctx.moveTo(baseX, baseY - size * 0.75);
    ctx.lineTo(baseX + half, baseY);
    ctx.lineTo(baseX + half - 38, baseY);
    ctx.closePath();
    ctx.fill();
}

function drawRoundedRect(x, y, w, h, r, fillColor, strokeColor) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    if (fillColor) {
        ctx.fillStyle = fillColor;
        ctx.fill();
    }
    if (strokeColor) {
        ctx.strokeStyle = strokeColor;
        ctx.stroke();
    }
}

function drawCampCollectible(key, spot, collected, pulse) {
    ctx.save();
    if (collected) ctx.globalAlpha = 0.35;

    if (key === 'tentBag') {
        drawRoundedRect(spot.x + 6, spot.y + 10, spot.w - 12, spot.h - 18, 14, '#5e35b1', '#d1c4e9');
        drawRoundedRect(spot.x + 12, spot.y + 18, spot.w - 24, 18, 6, '#7e57c2', '#ede7f6');
        ctx.fillStyle = '#b39ddb';
        ctx.fillRect(spot.x + 20, spot.y + 44, spot.w - 40, 8);
        ctx.strokeStyle = '#ede7f6';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(spot.x + 34, spot.y + 12);
        ctx.quadraticCurveTo(spot.x + spot.w * 0.5, spot.y - 8, spot.x + spot.w - 34, spot.y + 12);
        ctx.stroke();
    } else if (key === 'firewood') {
        const logY = spot.y + 40;
        ctx.fillStyle = '#6d4c41';
        ctx.fillRect(spot.x + 10, logY, spot.w - 18, 18);
        ctx.fillRect(spot.x + 20, logY - 18, spot.w - 20, 16);
        ctx.fillRect(spot.x + 4, logY + 18, spot.w - 28, 16);
        ctx.fillStyle = '#8d6e63';
        for (let i = 0; i < 6; i++) {
            ctx.beginPath();
            ctx.arc(spot.x + 16 + i * 18, logY + 9, 4, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (key === 'kettle') {
        drawRoundedRect(spot.x + 18, spot.y + 22, spot.w - 36, spot.h - 24, 16, '#90a4ae', '#eceff1');
        ctx.fillStyle = '#78909c';
        ctx.fillRect(spot.x + 30, spot.y + 44, spot.w - 58, 16);
        ctx.strokeStyle = '#eceff1';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(spot.x + spot.w * 0.5, spot.y + 24, 22, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#b0bec5';
        ctx.beginPath();
        ctx.moveTo(spot.x + spot.w - 24, spot.y + 42);
        ctx.lineTo(spot.x + spot.w + 10, spot.y + 48);
        ctx.lineTo(spot.x + spot.w - 20, spot.y + 60);
        ctx.closePath();
        ctx.fill();
    }

    ctx.restore();

    if (!collected) {
        const glow = 0.24 + pulse * 0.16;
        ctx.fillStyle = `rgba(255, 248, 225, ${glow.toFixed(3)})`;
        drawRoundedRect(spot.x - 6, spot.y - 6, spot.w + 12, spot.h + 12, 14, ctx.fillStyle, '#ffecb3');
        ctx.fillStyle = '#4e342e';
        ctx.font = '20px VT323';
        ctx.fillText(`${spot.label} (Click)`, spot.x + 6, spot.y - 10);
    }
}

function drawCampCollectScene() {
    drawBackground();
    const t = performance.now() * 0.0035;
    const pulse = (Math.sin(t) + 1) * 0.5;

    const groundGrad = ctx.createLinearGradient(0, 520, 0, 750);
    groundGrad.addColorStop(0, '#6d4c41');
    groundGrad.addColorStop(1, '#4e342e');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, 540, 1200, 210);

    // Trees + distant leaves
    for (let i = 0; i < 8; i++) {
        const x = 80 + i * 150;
        ctx.fillStyle = '#4e342e';
        ctx.fillRect(x, 330, 24, 210);
        ctx.fillStyle = '#689f38';
        ctx.beginPath();
        ctx.arc(x + 12, 300, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8bc34a';
        ctx.beginPath();
        ctx.arc(x + 1, 290, 26, 0, Math.PI * 2);
        ctx.arc(x + 24, 286, 21, 0, Math.PI * 2);
        ctx.fill();
    }

    // Decorative camp tent in background
    ctx.fillStyle = '#7b5e57';
    ctx.beginPath();
    ctx.moveTo(675, 540);
    ctx.lineTo(760, 428);
    ctx.lineTo(845, 540);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.moveTo(760, 428);
    ctx.lineTo(845, 540);
    ctx.lineTo(815, 540);
    ctx.closePath();
    ctx.fill();

    const hotspots = state.camp.hotspots;
    for (const [key, spot] of Object.entries(hotspots)) {
        drawCampCollectible(key, spot, state.camp.collected[key], pulse);
    }

    drawRoundedRect(90, 62, 1020, 54, 12, 'rgba(27, 18, 12, 0.56)', '#ffe0b2');
    ctx.fillStyle = '#fff8e1';
    ctx.font = '28px VT323';
    const itemNames = { tentBag: 'Túi lều', firewood: 'Củi khô', kettle: 'Ấm nước' };
    const status = Object.entries(state.camp.collected)
        .map(([k, v]) => `${itemNames[k] || k}: ${v ? 'OK' : '...'}`)
        .join(' | ');
    ctx.fillText(`Vật phẩm: ${status}`, 114, 98);
}

function drawCampTentScene() {
    drawBackground();
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(0, 540, 1200, 210);
    drawTent(state.camp.tentProgress);

    ctx.fillStyle = '#fffde7';
    ctx.font = '32px VT323';
    ctx.fillText(`Dựng lều: ${state.camp.tentProgress}%`, 430, 110);

    ctx.fillStyle = '#263238';
    ctx.fillRect(380, 140, 440, 20);
    ctx.fillStyle = '#81c784';
    ctx.fillRect(380, 140, 440 * (state.camp.tentProgress / 100), 20);
}

function drawCampFireScene() {
    drawBackground();
    const fireTime = performance.now() * 0.006;
    const flicker = 0.85 + Math.sin(fireTime * 3.6) * 0.12;

    const groundGrad = ctx.createLinearGradient(0, 520, 0, 750);
    groundGrad.addColorStop(0, '#6d4c41');
    groundGrad.addColorStop(1, '#4e342e');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, 540, 1200, 210);
    drawTent(100);

    const fire = state.camp.fire;

    // campfire stones and logs
    ctx.fillStyle = '#a1887f';
    for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(540 + i * 16, 566 + ((i % 2) * 3), 7, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(552, 546, 96, 14);
    ctx.fillRect(560, 558, 92, 12);

    // flame layers
    ctx.globalAlpha = 0.36 * flicker;
    ctx.fillStyle = '#ffeb3b';
    ctx.beginPath();
    ctx.ellipse(602, 520, 46, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.8 * flicker;
    ctx.fillStyle = '#ff9800';
    ctx.beginPath();
    ctx.ellipse(602, 526, 32, 50, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9 * flicker;
    ctx.fillStyle = '#ff7043';
    ctx.beginPath();
    ctx.ellipse(602, 532, 20, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // sparks
    ctx.fillStyle = '#ffca28';
    for (let i = 0; i < 7; i++) {
        const sx = 578 + i * 9 + Math.sin(fireTime + i) * 4;
        const sy = 500 - ((fireTime * 45 + i * 21) % 60);
        ctx.fillRect(sx, sy, 3, 3);
    }

    // timing bar and dynamic zone
    drawRoundedRect(fire.barMinX, 148, fire.barMaxX - fire.barMinX, 34, 10, '#212121', '#90a4ae');
    drawRoundedRect(fire.zoneX, 150, fire.zoneW, 30, 8, '#66bb6a', '#e8f5e9');
    drawRoundedRect(fire.needleX - 3, 140, 8, 50, 4, '#fffde7', '#b0bec5');

    drawRoundedRect(420, 62, 360, 56, 12, 'rgba(27, 18, 12, 0.56)', '#ffe0b2');
    ctx.fillStyle = '#fffde7';
    ctx.font = '28px VT323';
    ctx.fillText(`Nhóm lửa: ${fire.success}/${fire.target} | Độ khó Lv.${fire.level}`, 436, 100);
}

function drawCampGalleryScene() {
    drawBackground();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, 0, 1200, 750);
}

function updateCamp() {
    if (state.camp.step !== CAMP_STEP.FIRE) return;
    const fire = state.camp.fire;
    fire.needleX += fire.speed * fire.dir;
    if (fire.needleX > fire.barMaxX || fire.needleX < fire.barMinX) fire.dir *= -1;

    fire.zoneX += fire.zoneSpeed * fire.zoneDir;
    const zoneMaxX = fire.barMaxX - fire.zoneW;
    if (fire.zoneX >= zoneMaxX || fire.zoneX <= fire.barMinX) fire.zoneDir *= -1;
}

function drawGame() {
    if (state.phase === PHASE.KARAOKE) drawKaraokeScene();
    else if (state.phase === PHASE.CAMP) {
        if (state.camp.step === CAMP_STEP.COLLECT) drawCampCollectScene();
        else if (state.camp.step === CAMP_STEP.TENT) drawCampTentScene();
        else if (state.camp.step === CAMP_STEP.FIRE) drawCampFireScene();
        else drawCampGalleryScene();
    } else {
        drawBackground();
    }
}

function updateGame() {
    if (state.dialogueActive) return;
    if (state.phase === PHASE.CAMP) updateCamp();
}

function gameLoop() {
    updateGame();
    drawGame();
    requestAnimationFrame(gameLoop);
}

function setupImageFallbacks() {
    const imgs = document.querySelectorAll('.gallery-card img');
    imgs.forEach((img) => {
        img.addEventListener('error', () => {
            const fallback = img.dataset.fallback || 'Ảnh';
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="100%" height="100%" fill="#5d4037"/><text x="50%" y="50%" fill="#ffe0b2" font-family="sans-serif" font-size="42" text-anchor="middle" dominant-baseline="middle">${fallback}</text></svg>`;
            img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
        });
    });
}

function handleDebugSkip() {
    if (state.dialogueActive) {
        state.storyIndex = state.currentStory.length - 1;
        dialogueUI.click();
        return;
    }

    if (state.phase === PHASE.KARAOKE) {
        cleanupKaraokeAudio();
        state.karaoke.index = state.karaoke.songs.length;
        completeKaraoke();
        return;
    }

    if (state.phase === PHASE.CAMP) {
        if (state.camp.step !== CAMP_STEP.GALLERY) {
            state.camp.collected = { tentBag: true, firewood: true, kettle: true };
            state.camp.tentProgress = 100;
            state.camp.fire.success = state.camp.fire.target;
            openCampGallery();
        } else {
            finishAutumn();
        }
        return;
    }

    if (state.phase === PHASE.EPILOGUE) {
        markAutumnCompleted();
        window.location.href = '../../lobby.html';
    }
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'o' || e.key === 'p') {
        state.debugKeys[e.key] = true;
        if (state.debugKeys.o && state.debugKeys.p) handleDebugSkip();
    }

    if (state.phase === PHASE.CAMP && !state.dialogueActive && e.code === 'Space') {
        e.preventDefault();
        handleCampSpace();
    }
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'o' || e.key === 'p') state.debugKeys[e.key] = false;
});

canvas.addEventListener('mousedown', (e) => {
    if (state.phase !== PHASE.CAMP || state.dialogueActive) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (canvas.height / rect.height);
    handleCampClick(mx, my);
});

karaokeSubmitBtn.addEventListener('click', handleKaraokeSubmit);
karaokeSkipBtn.addEventListener('click', handleKaraokeSkipSong);
karaokeInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleKaraokeSubmit();
    }
});

finishAutumnBtn.addEventListener('click', finishAutumn);
returnLobbyBtn.addEventListener('click', () => {
    markAutumnCompleted();
    window.location.href = '../../lobby.html';
});

window.addEventListener('beforeunload', cleanupKaraokeAudio);

window.addEventListener('load', async () => {
    setupImageFallbacks();
    state.karaoke.songs = await loadKaraokeSongs();
    playDialogue(introDialogue, () => {
        transitionScene(() => startKaraoke());
    });
    gameLoop();
});
